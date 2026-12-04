export const REFINE_QUOTA_LIMIT = 1;
export const REFINE_QUOTA_WINDOW_SECONDS = 86400;

export interface RefineQuotaResult {
  success: boolean;
  remaining: number;
  resetAt: number;
  backend: "upstash" | "memory";
}

interface MemoryCounter {
  count: number;
  expiresAt: number;
}

const globalQuotaStore = globalThis as unknown as { __miHierroRefineQuota?: Map<string, MemoryCounter> };
const counters = globalQuotaStore.__miHierroRefineQuota ?? new Map<string, MemoryCounter>();
globalQuotaStore.__miHierroRefineQuota = counters;

function redisConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

function quotaKey(jobId: string): string {
  return `mi-hierro:forge:refine:${jobId}`;
}

function memoryConsume(jobId: string): RefineQuotaResult {
  const now = Date.now();
  const existing = counters.get(jobId);
  if (!existing || existing.expiresAt <= now) {
    const resetAt = now + REFINE_QUOTA_WINDOW_SECONDS * 1000;
    counters.set(jobId, { count: 1, expiresAt: resetAt });
    return { success: true, remaining: 0, resetAt, backend: "memory" };
  }
  existing.count += 1;
  return {
    success: existing.count <= REFINE_QUOTA_LIMIT,
    remaining: Math.max(0, REFINE_QUOTA_LIMIT - existing.count),
    resetAt: existing.expiresAt,
    backend: "memory",
  };
}

async function upstashConsume(jobId: string, url: string, token: string): Promise<RefineQuotaResult> {
  const response = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      ["INCR", quotaKey(jobId)],
      ["EXPIRE", quotaKey(jobId), String(REFINE_QUOTA_WINDOW_SECONDS), "NX"],
    ]),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Upstash respondió ${response.status}`);
  const payload = (await response.json()) as Array<{ result?: number; error?: string }>;
  const count = Number(payload[0]?.result ?? 1);
  return {
    success: count <= REFINE_QUOTA_LIMIT,
    remaining: Math.max(0, REFINE_QUOTA_LIMIT - count),
    resetAt: Date.now() + REFINE_QUOTA_WINDOW_SECONDS * 1000,
    backend: "upstash",
  };
}

async function upstashRelease(jobId: string, url: string, token: string): Promise<void> {
  await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([["DECR", quotaKey(jobId)]]),
    cache: "no-store",
  });
}

export async function consumeRefinement(jobId: string): Promise<RefineQuotaResult> {
  const config = redisConfig();
  if (!config) return memoryConsume(jobId);
  try {
    return await upstashConsume(jobId, config.url, config.token);
  } catch {
    return memoryConsume(jobId);
  }
}

export async function releaseRefinement(jobId: string): Promise<void> {
  const memory = counters.get(jobId);
  if (memory) {
    memory.count = Math.max(0, memory.count - 1);
    if (memory.count === 0) counters.delete(jobId);
  }
  const config = redisConfig();
  if (!config) return;
  try {
    await upstashRelease(jobId, config.url, config.token);
  } catch {
    return;
  }
}

export function resetMemoryRefineQuota(): void {
  counters.clear();
}
