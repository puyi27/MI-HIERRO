import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetMemoryJobStore } from "@/lib/forge/jobStore";
import {
  SEMANTIC_CACHE_VERSION,
  readSemanticCache,
  resetMemorySemanticCache,
  semanticCacheKey,
  writeSemanticCache,
} from "@/lib/forge/semanticCache";
import { resetMemoryRateLimit } from "@/lib/security/rate-limit";
import type { ForgeSessionRequest } from "@/types/forgeV3";

delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;
delete process.env.DATABASE_URL;
delete process.env.GEMINI_API_KEY;

const { POST } = await import("@/app/api/forge/sessions/route");

const BASE_REQUEST: ForgeSessionRequest = {
  initials: "AB",
  profile: "GANADERIA_BRAVA",
  useCase: "FORJA_FISICA",
  school: "TRADICIONAL",
  architecture: "MAESTRO_AUTO",
  finial: "AUTO",
  strokeCharacter: "EQUILIBRADO",
  blacksmithNote: "",
};

function sessionRequest(body: unknown, device: string): Request {
  return new Request("http://localhost:3000/api/forge/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-device-id": device },
    body: JSON.stringify(body),
  });
}

function completedEvent(text: string): Record<string, unknown> {
  const events = text
    .split("\n\n")
    .filter(Boolean)
    .map((block) => JSON.parse(block.split("\n").find((line) => line.startsWith("data: "))!.slice(6)));
  return events.at(-1) as Record<string, unknown>;
}

beforeEach(() => {
  resetMemoryJobStore();
  resetMemorySemanticCache();
  resetMemoryRateLimit();
  delete process.env.FORGE_KILL_SWITCH;
  process.env.RECRAFT_API_KEY = "test-recraft-key";
  process.env.RECRAFT_STYLE_V4_TRADICIONAL = "style-test";
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.RECRAFT_API_KEY;
  delete process.env.RECRAFT_STYLE_V4_TRADICIONAL;
});

describe("clave de caché semántica", () => {
  it("es determinista e ignora el orden de construcción del objeto", () => {
    const first = semanticCacheKey({ ...BASE_REQUEST });
    const second = semanticCacheKey({
      blacksmithNote: "",
      strokeCharacter: "EQUILIBRADO",
      finial: "AUTO",
      architecture: "MAESTRO_AUTO",
      school: "TRADICIONAL",
      useCase: "FORJA_FISICA",
      profile: "GANADERIA_BRAVA",
      initials: "AB",
    });
    expect(first).toBe(second);
    expect(first).toMatch(/^[a-f0-9]{64}$/);
  });

  it("distingue escuela, arquitectura, remate, grosor y perfil", () => {
    const base = semanticCacheKey(BASE_REQUEST);
    expect(semanticCacheKey({ ...BASE_REQUEST, school: "MONOGRAMA" })).not.toBe(base);
    expect(semanticCacheKey({ ...BASE_REQUEST, architecture: "HERRADURA_ARO" })).not.toBe(base);
    expect(semanticCacheKey({ ...BASE_REQUEST, finial: "CORONA" })).not.toBe(base);
    expect(semanticCacheKey({ ...BASE_REQUEST, strokeCharacter: "ROBUSTO" })).not.toBe(base);
    expect(semanticCacheKey({ ...BASE_REQUEST, profile: "NOVILLERO" })).not.toBe(base);
    expect(semanticCacheKey({ ...BASE_REQUEST, initials: "CD" })).not.toBe(base);
  });

  it("se desactiva cuando hay nota de fragua", () => {
    expect(semanticCacheKey({ ...BASE_REQUEST, blacksmithNote: "remate ancho" })).toBeNull();
  });

  it("guarda y recupera la carga validada", async () => {
    const key = semanticCacheKey(BASE_REQUEST)!;
    expect(await readSemanticCache(key)).toBeNull();

    await writeSemanticCache(key, {
      version: SEMANTIC_CACHE_VERSION,
      entries: [
        {
          slot: 0,
          archetype: "ARQ_CORONA_GANADERA",
          archetypeLabel: "Emblema coronado de finca",
          forgeabilityIndex: 81,
          scores: { legibility: 90, balance: 80, forgeability: 81 },
          maskBase64: Buffer.from("mask").toString("base64"),
        },
      ],
    });

    expect(SEMANTIC_CACHE_VERSION).toBe(9);
    const cached = await readSemanticCache(key);
    expect(cached?.entries).toHaveLength(1);
    expect(cached?.entries[0].archetype).toBe("ARQ_CORONA_GANADERA");
    expect(cached?.entries[0].archetypeLabel).toBe("Emblema coronado de finca");
  });
});

describe("reutilización en la sesión SSE", () => {
  it("sirve la segunda forja idéntica desde caché sin volver a Recraft", async () => {
    const cross = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#FFFFFF"/><rect x="482" y="150" width="60" height="724" fill="#000000"/><rect x="150" y="482" width="724" height="60" fill="#000000"/></svg>`;
    const png = await sharp(Buffer.from(cross)).png().toBuffer();
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ data: [{ b64_json: png.toString("base64") }] }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const first = await POST(sessionRequest(BASE_REQUEST, "device-cache-1"));
    expect(first.status).toBe(200);
    const firstEvent = completedEvent(await first.text());
    expect(firstEvent.cached).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(5);

    resetMemoryRateLimit();
    const second = await POST(sessionRequest(BASE_REQUEST, "device-cache-2"));
    expect(second.status).toBe(200);
    const secondText = await second.text();
    const secondEvent = completedEvent(secondText);
    expect(secondEvent.cached).toBe(true);
    expect((secondEvent.proposals as unknown[]).length).toBe(5);
    expect(fetchMock).toHaveBeenCalledTimes(5);
    expect(secondText).not.toContain("<svg");
    expect(secondText).not.toContain("<path");
    expect(secondText).not.toContain("base64");
  });

  it("no reutiliza caché si hay nota de fragua", async () => {
    const cross = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#FFFFFF"/><rect x="482" y="150" width="60" height="724" fill="#000000"/><rect x="150" y="482" width="724" height="60" fill="#000000"/></svg>`;
    const png = await sharp(Buffer.from(cross)).png().toBuffer();
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ data: [{ b64_json: png.toString("base64") }] }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const body = { ...BASE_REQUEST, blacksmithNote: "trazo más ancho" };
    const first = await POST(sessionRequest(body, "device-cache-3"));
    await first.text();
    resetMemoryRateLimit();
    const second = await POST(sessionRequest(body, "device-cache-4"));
    const secondEvent = completedEvent(await second.text());
    expect(secondEvent.cached).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(10);
  });

  it("omite la caché cuando se solicita una remesa nueva con fresh=true", async () => {
    const cross = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#FFFFFF"/><rect x="482" y="150" width="60" height="724" fill="#000000"/><rect x="150" y="482" width="724" height="60" fill="#000000"/></svg>`;
    const png = await sharp(Buffer.from(cross)).png().toBuffer();
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ data: [{ b64_json: png.toString("base64") }] }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const first = await POST(sessionRequest(BASE_REQUEST, "device-cache-5"));
    await first.text();
    resetMemoryRateLimit();

    const second = await POST(sessionRequest({ ...BASE_REQUEST, fresh: true }, "device-cache-6"));
    const secondEvent = completedEvent(await second.text());
    expect(secondEvent.cached).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(10);
  });

  it("nunca guarda sesiones incompletas de menos de 5 arquetipos en la caché semántica", async () => {
    const cross = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#FFFFFF"/><rect x="482" y="150" width="60" height="724" fill="#000000"/><rect x="150" y="482" width="724" height="60" fill="#000000"/></svg>`;
    const empty = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#FFFFFF"/></svg>`;
    const crossPng = await sharp(Buffer.from(cross)).png().toBuffer();
    const emptyPng = await sharp(Buffer.from(empty)).png().toBuffer();
    let call = 0;
    const fetchMock = vi.fn(async () => {
      call += 1;
      const chosen = call === 2 || call === 6 ? emptyPng : crossPng;
      return new Response(JSON.stringify({ data: [{ b64_json: chosen.toString("base64") }] }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const req = { ...BASE_REQUEST, initials: "ZV" };
    const first = await POST(sessionRequest(req, "device-cache-7"));
    const firstEvent = completedEvent(await first.text());
    expect((firstEvent.proposals as unknown[]).length).toBe(4);
    expect(await readSemanticCache(semanticCacheKey(req)!)).toBeNull();
  });
});
