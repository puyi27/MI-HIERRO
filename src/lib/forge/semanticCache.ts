import { createHash } from "node:crypto";
import { z } from "zod";
import { V3_ARCHETYPES, forgeScoresSchema, type ForgeSessionRequest } from "@/types/forgeV3";

export const SEMANTIC_CACHE_VERSION = 1;
export const SEMANTIC_CACHE_TTL_SECONDS = 604800;

const CACHE_PREFIX = "forge:semantic:";

export const semanticCacheEntrySchema = z
  .object({
    slot: z.number().int().min(0).max(4),
    archetype: z.enum(V3_ARCHETYPES),
    forgeabilityIndex: z.number().int().min(0).max(100),
    scores: forgeScoresSchema,
    maskBase64: z.string().min(1),
    clientReasonEs: z.string().min(2).max(200).optional(),
  })
  .strict();

export const semanticCachePayloadSchema = z
  .object({
    version: z.literal(SEMANTIC_CACHE_VERSION),
    entries: z.array(semanticCacheEntrySchema).min(1).max(5),
  })
  .strict();

export type SemanticCacheEntry = z.infer<typeof semanticCacheEntrySchema>;
export type SemanticCachePayload = z.infer<typeof semanticCachePayloadSchema>;

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

const globalCacheStore = globalThis as unknown as { __miHierroSemanticCache?: Map<string, MemoryEntry> };
const memoryCache = globalCacheStore.__miHierroSemanticCache ?? new Map<string, MemoryEntry>();
globalCacheStore.__miHierroSemanticCache = memoryCache;

function redisConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

async function redisCommand(args: ReadonlyArray<string>): Promise<unknown> {
  const config = redisConfig();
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

export function semanticCacheKey(request: ForgeSessionRequest): string | null {
  if (request.blacksmithNote.trim().length > 0) return null;
  const material = [
    request.initials,
    request.school,
    request.architecture,
    request.finial,
    request.strokeCharacter,
    request.profile,
  ].join("|");
  return createHash("sha256").update(`v${SEMANTIC_CACHE_VERSION}|${material}`).digest("hex");
}

function parsePayload(raw: string | null): SemanticCachePayload | null {
  if (!raw) return null;
  try {
    return semanticCachePayloadSchema.parse(JSON.parse(raw));
  } catch {
    return null;
  }
}

export async function readSemanticCache(key: string): Promise<SemanticCachePayload | null> {
  let raw: string | null = null;
  try {
    const stored = await redisCommand(["GET", `${CACHE_PREFIX}${key}`]);
    raw = typeof stored === "string" ? stored : null;
  } catch {
    raw = null;
  }
  if (!raw) {
    const memory = memoryCache.get(key);
    if (!memory || memory.expiresAt <= Date.now()) {
      memoryCache.delete(key);
      return null;
    }
    raw = memory.value;
  }
  return parsePayload(raw);
}

export async function writeSemanticCache(key: string, payload: SemanticCachePayload): Promise<void> {
  const parsed = semanticCachePayloadSchema.parse(payload);
  const raw = JSON.stringify(parsed);
  memoryCache.set(key, { value: raw, expiresAt: Date.now() + SEMANTIC_CACHE_TTL_SECONDS * 1000 });
  try {
    await redisCommand(["SET", `${CACHE_PREFIX}${key}`, raw, "EX", String(SEMANTIC_CACHE_TTL_SECONDS)]);
  } catch {
    return;
  }
}

export function resetMemorySemanticCache(): void {
  memoryCache.clear();
}
