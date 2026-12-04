import { createHash, randomBytes, randomInt } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import type { NextResponse } from "next/server";
import { isServerlessRuntime } from "@/lib/runtime";
import { redisRestConfig } from "@/lib/redis/config";
import {
  applySessionCookie,
  createSessionCookieValue,
  createSessionToken,
  readSessionCookie,
  resolveForgeSession,
  SESSION_TTL_SECONDS,
  sessionCookieOptions,
  verifySessionCookieValue,
} from "@/lib/security/session";
import { getStore } from "@/lib/store";
import type { ForgeStore, ForgeUserRecord } from "@/lib/store/types";

const CHALLENGE_TTL_SECONDS = 900;
const CHALLENGE_REDIS_PREFIX = "mi-hierro:auth:tok:";
const CODE_REDIS_PREFIX = "mi-hierro:auth:code:";

interface MemoryChallenge {
  email: string;
  tokenHash: string;
  codeHash: string;
  expiresAt: number;
  consumedAt: number | null;
}

const globalForAuth = globalThis as unknown as {
  miHierroAuthPrisma?: PrismaClient;
  miHierroAuthChallenges?: Map<string, MemoryChallenge>;
};

const memoryChallenges = globalForAuth.miHierroAuthChallenges ?? new Map<string, MemoryChallenge>();
globalForAuth.miHierroAuthChallenges = memoryChallenges;

function prismaAuth(): PrismaClient | null {
  if (!process.env.DATABASE_URL?.trim()) return null;
  if (!globalForAuth.miHierroAuthPrisma) {
    globalForAuth.miHierroAuthPrisma = new PrismaClient();
  }
  return globalForAuth.miHierroAuthPrisma;
}

export function normalizeAuthEmail(email: string): string {
  return email.trim().toLowerCase();
}

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function pruneMemoryChallenges(): void {
  const now = Date.now();
  for (const [key, item] of memoryChallenges) {
    if (item.expiresAt <= now || item.consumedAt !== null) memoryChallenges.delete(key);
  }
}

async function redisAuthCommand(args: ReadonlyArray<string>): Promise<unknown> {
  const config = redisRestConfig();
  if (!config) return null;
  const response = await fetch(`${config.url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([args]),
    cache: "no-store",
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as Array<{ result?: unknown; error?: string }>;
  if (!Array.isArray(payload) || payload[0]?.error) return null;
  return payload[0]?.result ?? null;
}

export async function issueLoginChallenge(email: string): Promise<{ token: string; code: string; expiresAt: number }> {
  const normalized = normalizeAuthEmail(email);
  const token = randomBytes(32).toString("base64url");
  const code = String(randomInt(100_000, 1_000_000));
  const tokenHash = sha256(token);
  const codeHash = sha256(`${normalized}:${code}`);
  const expiresAt = Date.now() + CHALLENGE_TTL_SECONDS * 1000;

  const prisma = prismaAuth();
  if (prisma) {
    await prisma.authLoginToken.create({
      data: {
        email: normalized,
        tokenHash,
        codeHash,
        expiresAt: new Date(expiresAt),
      },
    });
    return { token, code, expiresAt };
  }

  pruneMemoryChallenges();
  memoryChallenges.set(tokenHash, {
    email: normalized,
    tokenHash,
    codeHash,
    expiresAt,
    consumedAt: null,
  });

  if (redisRestConfig()) {
    const payload = JSON.stringify({ email: normalized, tokenHash, codeHash, expiresAt });
    await Promise.all([
      redisAuthCommand(["SET", `${CHALLENGE_REDIS_PREFIX}${tokenHash}`, payload, "EX", String(CHALLENGE_TTL_SECONDS)]),
      redisAuthCommand(["SET", `${CODE_REDIS_PREFIX}${codeHash}`, tokenHash, "EX", String(CHALLENGE_TTL_SECONDS)]),
    ]).catch(() => undefined);
  }

  return { token, code, expiresAt };
}

export async function consumeLoginToken(token: string): Promise<string | null> {
  const trimmed = token.trim();
  if (trimmed.length < 16) return null;
  const tokenHash = sha256(trimmed);

  const prisma = prismaAuth();
  if (prisma) {
    const now = new Date();
    const record = await prisma.authLoginToken.findUnique({ where: { tokenHash } });
    if (!record || record.consumedAt || record.expiresAt <= now) return null;
    const claimed = await prisma.authLoginToken.updateMany({
      where: { id: record.id, consumedAt: null, expiresAt: { gt: now } },
      data: { consumedAt: now },
    });
    return claimed.count === 1 ? record.email : null;
  }

  if (redisRestConfig()) {
    const stored = await redisAuthCommand(["GETDEL", `${CHALLENGE_REDIS_PREFIX}${tokenHash}`]).catch(() => null);
    if (typeof stored === "string") {
      try {
        const parsed = JSON.parse(stored) as { email?: string; expiresAt?: number; codeHash?: string };
        if (parsed.email && parsed.expiresAt && parsed.expiresAt > Date.now()) {
          if (parsed.codeHash) {
            await redisAuthCommand(["DEL", `${CODE_REDIS_PREFIX}${parsed.codeHash}`]).catch(() => undefined);
          }
          return parsed.email;
        }
      } catch {
        return null;
      }
    }
  }

  pruneMemoryChallenges();
  const entry = memoryChallenges.get(tokenHash);
  if (!entry || entry.consumedAt !== null || entry.expiresAt <= Date.now()) return null;
  entry.consumedAt = Date.now();
  memoryChallenges.delete(tokenHash);
  return entry.email;
}

export async function consumeLoginCode(email: string, code: string): Promise<string | null> {
  const normalized = normalizeAuthEmail(email);
  const digits = code.replace(/\s+/g, "").trim();
  if (!/^\d{6}$/.test(digits)) return null;
  const codeHash = sha256(`${normalized}:${digits}`);

  const prisma = prismaAuth();
  if (prisma) {
    const now = new Date();
    const record = await prisma.authLoginToken.findFirst({
      where: { email: normalized, codeHash, consumedAt: null, expiresAt: { gt: now } },
      orderBy: { createdAt: "desc" },
    });
    if (!record) return null;
    const claimed = await prisma.authLoginToken.updateMany({
      where: { id: record.id, consumedAt: null, expiresAt: { gt: now } },
      data: { consumedAt: now },
    });
    return claimed.count === 1 ? record.email : null;
  }

  if (redisRestConfig()) {
    const tokenHash = await redisAuthCommand(["GETDEL", `${CODE_REDIS_PREFIX}${codeHash}`]).catch(() => null);
    if (typeof tokenHash === "string" && tokenHash) {
      const stored = await redisAuthCommand(["GETDEL", `${CHALLENGE_REDIS_PREFIX}${tokenHash}`]).catch(() => null);
      if (typeof stored === "string") {
        try {
          const parsed = JSON.parse(stored) as { email?: string; expiresAt?: number };
          if (parsed.email === normalized && parsed.expiresAt && parsed.expiresAt > Date.now()) {
            return parsed.email;
          }
        } catch {
          return null;
        }
      }
    }
  }

  pruneMemoryChallenges();
  let matched: MemoryChallenge | null = null;
  for (const item of memoryChallenges.values()) {
    if (item.email === normalized && item.codeHash === codeHash && item.consumedAt === null) {
      matched = item;
    }
  }
  if (!matched || matched.expiresAt <= Date.now()) return null;
  matched.consumedAt = Date.now();
  memoryChallenges.delete(matched.tokenHash);
  return matched.email;
}

export async function completeEmailSignIn(
  request: Request,
  store: ForgeStore,
  email: string,
): Promise<{ user: ForgeUserRecord; cookieValue: string }> {
  const normalized = normalizeAuthEmail(email);
  const verifiedAt = new Date().toISOString();
  const existing = await store.getForgeUserByEmail(normalized);

  const currentToken = verifySessionCookieValue(readSessionCookie(request));
  const currentUser = currentToken ? await store.getForgeUserByToken(currentToken) : null;

  if (existing) {
    if (currentUser && currentUser.id !== existing.id && !currentUser.email) {
      await store.adoptUserAssets(currentUser.id, existing.id);
    }
    const updated =
      existing.emailVerifiedAt === null || existing.emailVerifiedAt === undefined
        ? ((await store.updateForgeUser(existing.id, { emailVerifiedAt: verifiedAt })) ?? existing)
        : existing;
    return { user: updated, cookieValue: createSessionCookieValue(updated.sessionToken) };
  }

  if (currentUser && !currentUser.email) {
    const upgraded =
      (await store.updateForgeUser(currentUser.id, { email: normalized, emailVerifiedAt: verifiedAt })) ?? currentUser;
    return { user: upgraded, cookieValue: createSessionCookieValue(upgraded.sessionToken) };
  }

  const freshToken = createSessionToken();
  const created = await store.createForgeUser({
    sessionToken: freshToken,
    email: normalized,
    emailVerifiedAt: verifiedAt,
  });
  return { user: created, cookieValue: createSessionCookieValue(created.sessionToken) };
}

export function applyVerifiedSessionCookie(response: NextResponse, cookieValue: string): NextResponse {
  return applySessionCookie(response, {
    user: {
      id: "",
      sessionToken: "",
      email: null,
      name: null,
      activePack: "FREE",
      creditsLimit: 2,
      creditsUsed: 0,
      unlimited: false,
      createdAt: "",
      updatedAt: "",
    },
    cookieValue,
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse): NextResponse {
  const options = sessionCookieOptions(0);
  response.cookies.set({
    name: options.name,
    value: "",
    httpOnly: options.httpOnly,
    sameSite: options.sameSite,
    secure: options.secure,
    path: options.path,
    maxAge: 0,
  });
  return response;
}

export async function resolveVerifiedUser(request: Request): Promise<ForgeUserRecord | null> {
  const token = verifySessionCookieValue(readSessionCookie(request));
  if (!token) return null;
  try {
    const store = await getStore();
    const user = await store.getForgeUserByToken(token);
    if (!user || !user.email) return null;
    return user;
  } catch {
    return null;
  }
}

export async function resolveSessionForForge(
  request: Request,
): Promise<{ userId: string; cookieValue?: string; maxAge?: number } | null> {
  if (isServerlessRuntime() && !process.env.DATABASE_URL?.trim()) return null;
  try {
    const store = await getStore();
    const session = await resolveForgeSession(request, store);
    return {
      userId: session.user.id,
      cookieValue: session.cookieValue,
      maxAge: session.maxAge,
    };
  } catch {
    return null;
  }
}

export function safeRedirectPath(value: string | null | undefined, fallback = "/mis-hierros"): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) return fallback;
  return trimmed;
}

export function resetMemoryAuthChallenges(): void {
  memoryChallenges.clear();
}
