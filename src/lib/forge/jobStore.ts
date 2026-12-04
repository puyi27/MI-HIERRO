import { forgeJobContextSchema, forgeJobSnapshotSchema, type ForgeJobContextV3, type ForgeJobSnapshot } from "@/types/forgeV3";
import { getPersistedRenderMask } from "@/lib/forge/forgePersistence";
import { redisRestConfig } from "@/lib/redis/config";

const JOB_TTL_SECONDS = 600;
const RENDER_TTL_SECONDS = 600;
const CONTEXT_TTL_SECONDS = 600;
const JOB_PREFIX = "forge:job:";
const RENDER_PREFIX = "forge:render:";
const CONTEXT_PREFIX = "forge:ctx:";

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

interface ForgeMemoryStore {
  jobs: Map<string, MemoryEntry>;
  renders: Map<string, MemoryEntry>;
  contexts: Map<string, MemoryEntry>;
}

const globalForgeStore = globalThis as unknown as { __miHierroForgeStore?: ForgeMemoryStore };
const forgeStore: ForgeMemoryStore =
  globalForgeStore.__miHierroForgeStore ?? { jobs: new Map(), renders: new Map(), contexts: new Map() };
globalForgeStore.__miHierroForgeStore = forgeStore;

const memoryJobs = forgeStore.jobs;
const memoryRenders = forgeStore.renders;
const memoryContexts = forgeStore.contexts;

function redisConfig() {
  return redisRestConfig();
}

function pruneMemory(): void {
  const now = Date.now();
  for (const store of [memoryJobs, memoryRenders, memoryContexts]) {
    for (const [key, entry] of store) {
      if (entry.expiresAt <= now) store.delete(key);
    }
  }
}

function memoryGet(store: Map<string, MemoryEntry>, key: string): string | null {
  pruneMemory();
  const entry = store.get(key);
  return entry && entry.expiresAt > Date.now() ? entry.value : null;
}

function memorySet(store: Map<string, MemoryEntry>, key: string, value: string, ttlSeconds: number): void {
  store.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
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

export async function getJob(jobId: string): Promise<ForgeJobSnapshot | null> {
  let raw: string | null = null;
  try {
    const stored = await redisCommand(["GET", `${JOB_PREFIX}${jobId}`]);
    raw = typeof stored === "string" ? stored : null;
  } catch {
    raw = null;
  }
  if (!raw) raw = memoryGet(memoryJobs, jobId);
  if (!raw) return null;
  try {
    return forgeJobSnapshotSchema.parse(JSON.parse(raw));
  } catch {
    return null;
  }
}

export async function saveJob(snapshot: ForgeJobSnapshot): Promise<void> {
  const parsed = forgeJobSnapshotSchema.parse(snapshot);
  const raw = JSON.stringify(parsed);
  memorySet(memoryJobs, parsed.jobId, raw, JOB_TTL_SECONDS);
  try {
    await redisCommand(["SET", `${JOB_PREFIX}${parsed.jobId}`, raw, "EX", String(JOB_TTL_SECONDS)]);
  } catch {
    return;
  }
}

export async function deleteJob(jobId: string): Promise<void> {
  memoryJobs.delete(jobId);
  try {
    await redisCommand(["DEL", `${JOB_PREFIX}${jobId}`]);
  } catch {
    return;
  }
}

export async function putRender(renderId: string, base64Png: string): Promise<void> {
  memorySet(memoryRenders, renderId, base64Png, RENDER_TTL_SECONDS);
  try {
    await redisCommand(["SET", `${RENDER_PREFIX}${renderId}`, base64Png, "EX", String(RENDER_TTL_SECONDS)]);
  } catch {
    return;
  }
}

export async function getRender(renderId: string): Promise<Buffer | null> {
  let raw: string | null = null;
  try {
    const stored = await redisCommand(["GET", `${RENDER_PREFIX}${renderId}`]);
    raw = typeof stored === "string" ? stored : null;
  } catch {
    raw = null;
  }
  if (!raw) raw = memoryGet(memoryRenders, renderId);
  if (raw) {
    const buffer = Buffer.from(raw, "base64");
    return buffer.length > 0 ? buffer : null;
  }
  const persisted = await getPersistedRenderMask(renderId);
  if (!persisted) return null;
  await putRender(renderId, persisted.toString("base64"));
  return persisted;
}

export async function putJobContext(context: ForgeJobContextV3): Promise<void> {
  const parsed = forgeJobContextSchema.parse(context);
  const raw = JSON.stringify(parsed);
  memorySet(memoryContexts, parsed.jobId, raw, CONTEXT_TTL_SECONDS);
  try {
    await redisCommand(["SET", `${CONTEXT_PREFIX}${parsed.jobId}`, raw, "EX", String(CONTEXT_TTL_SECONDS)]);
  } catch {
    return;
  }
}

export async function getJobContext(jobId: string): Promise<ForgeJobContextV3 | null> {
  let raw: string | null = null;
  try {
    const stored = await redisCommand(["GET", `${CONTEXT_PREFIX}${jobId}`]);
    raw = typeof stored === "string" ? stored : null;
  } catch {
    raw = null;
  }
  if (!raw) raw = memoryGet(memoryContexts, jobId);
  if (!raw) return null;
  try {
    return forgeJobContextSchema.parse(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function resetMemoryJobStore(): void {
  memoryJobs.clear();
  memoryRenders.clear();
  memoryContexts.clear();
}
