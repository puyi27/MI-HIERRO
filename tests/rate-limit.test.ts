import { beforeEach, describe, expect, it, vi } from "vitest";
import { redisRestConfig } from "@/lib/redis/config";
import { rateLimit, releaseRateLimit, resetMemoryRateLimit } from "@/lib/security/rate-limit";

beforeEach(() => {
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.KV_REST_API_URL;
  delete process.env.KV_REST_API_TOKEN;
  resetMemoryRateLimit();
});

describe("rate limit local", () => {
  it("permite hasta el límite y bloquea después", async () => {
    const first = await rateLimit("test:a", 2, 60);
    const second = await rateLimit("test:a", 2, 60);
    const third = await rateLimit("test:a", 2, 60);
    expect(first.success).toBe(true);
    expect(second.success).toBe(true);
    expect(second.remaining).toBe(0);
    expect(third.success).toBe(false);
    expect(first.backend).toBe("memory");
  });

  it("aísla contadores por clave", async () => {
    await rateLimit("test:b", 1, 60);
    const blocked = await rateLimit("test:b", 1, 60);
    const other = await rateLimit("test:c", 1, 60);
    expect(blocked.success).toBe(false);
    expect(other.success).toBe(true);
  });

  it("resuelve Redis desde UPSTASH_REDIS_REST_* o respaldo KV_REST_API_* de Vercel", () => {
    expect(redisRestConfig()).toBeNull();
    process.env.KV_REST_API_URL = "https://kv.example.upstash.io/";
    process.env.KV_REST_API_TOKEN = "kv-token";
    expect(redisRestConfig()).toEqual({ url: "https://kv.example.upstash.io", token: "kv-token" });
    process.env.UPSTASH_REDIS_REST_URL = "https://primary.example.upstash.io/";
    process.env.UPSTASH_REDIS_REST_TOKEN = "primary-token";
    expect(redisRestConfig()).toEqual({ url: "https://primary.example.upstash.io", token: "primary-token" });
  });

  it("libera el cupo consumido tanto en memoria como en Redis", async () => {
    const first = await rateLimit("test:release", 1, 60);
    expect(first.success).toBe(true);
    expect((await rateLimit("test:release", 1, 60)).success).toBe(false);

    await releaseRateLimit("test:release", "memory");
    await releaseRateLimit("test:release", "memory");
    expect((await rateLimit("test:release", 1, 60)).success).toBe(true);

    const fetchMock = vi.fn(async () => new Response(JSON.stringify([{ result: 0 }]), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    process.env.UPSTASH_REDIS_REST_URL = "https://primary.example.upstash.io";
    process.env.UPSTASH_REDIS_REST_TOKEN = "primary-token";

    await releaseRateLimit("test:release", "memory");
    expect(fetchMock).not.toHaveBeenCalled();

    await releaseRateLimit("test:release", "upstash");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(String(init.body)).toContain("\"DECR\",\"mi-hierro:test:release\"");
    vi.unstubAllGlobals();
  });
});
