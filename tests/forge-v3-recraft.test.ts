import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  GEMINI_IMAGE_MODEL,
  RECRAFT_V4_MODEL,
  RecraftV4Error,
  buildRecraftV4Body,
  forgeImageProvider,
  generateRecraftV4Batch,
  recraftV4StyleId,
} from "@/lib/ai/recraftV4Client";
import type { RecraftPromptInput } from "@/lib/ai/recraftV4Client";
import { V3_ARCHETYPES } from "@/types/forgeV3";

const fetchMock = vi.fn();
const geminiImageMock = vi.hoisted(() => ({
  calls: [] as Array<{ model: string; contents: unknown; config: Record<string, unknown> }>,
  base64: "",
}));

vi.stubGlobal("fetch", fetchMock);

vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = {
      generateContent: async (request: {
        model?: unknown;
        contents?: unknown;
        config?: Record<string, unknown>;
      }) => {
        geminiImageMock.calls.push({
          model: String(request.model ?? ""),
          contents: request.contents,
          config: request.config ?? {},
        });
        return {
          candidates: [
            {
              content: {
                parts: geminiImageMock.base64
                  ? [{ inlineData: { mimeType: "image/png", data: geminiImageMock.base64 } }]
                  : [],
              },
            },
          ],
        };
      },
    };
  },
}));

const PNG_BASE64 = Buffer.from("fake-raster-bytes").toString("base64");

function prompts(count = 5): RecraftPromptInput[] {
  return V3_ARCHETYPES.slice(0, count).map((archetype, index) => ({
    archetype,
    prompt: `Forged geometry proposal number ${index + 1} for exact initials AB.`,
  }));
}

function okResponse(): Response {
  return new Response(JSON.stringify({ data: [{ b64_json: PNG_BASE64 }] }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

beforeEach(() => {
  fetchMock.mockReset();
  geminiImageMock.calls = [];
  geminiImageMock.base64 = PNG_BASE64;
  process.env.RECRAFT_API_KEY = "test-recraft-key";
  delete process.env.FORGE_IMAGE_PROVIDER;
  delete process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_IMAGE_MODEL;
  delete process.env.RECRAFT_STYLE_V4_TRADICIONAL;
  delete process.env.RECRAFT_STYLE_V4_MONOGRAMA;
  delete process.env.RECRAFT_STYLE_V4_HERALDICO;
  delete process.env.RECRAFT_STYLE_V4_GEOMETRICO;
  delete process.env.RECRAFT_STYLE_TRADICIONAL;
  delete process.env.RECRAFT_STYLE_MONOGRAMA;
  delete process.env.RECRAFT_STYLE_HERALDICO;
  delete process.env.RECRAFT_STYLE_GEOMETRICO;
});

describe("cliente Recraft V4.1 y proveedor de imagen", () => {
  it("construye un payload recraftv4_1 limpio sin style_id ni style_match ni parámetros de V3", () => {
    const body = buildRecraftV4Body("forged monogram", "style-123");
    const keys = Object.keys(body);
    expect(RECRAFT_V4_MODEL).toBe("recraftv4_1");
    expect(forgeImageProvider()).toBe("recraft");
    expect(body.model).toBe("recraftv4_1");
    expect(body.size).toBe("1024x1024");
    expect(body.response_format).toBe("b64_json");
    expect(body.controls.colors[0].rgb).toEqual([0, 0, 0]);
    expect(body.controls.background_color.rgb).toEqual([255, 255, 255]);
    for (const forbidden of [
      "style_id",
      "style_match",
      "style",
      "negative_prompt",
      "text_layout",
      "artistic_level",
      "style_reference_urls",
    ]) {
      expect(keys).not.toContain(forbidden);
    }
  });

  it("permite alternar a gemini-3.1-flash-image mediante FORGE_IMAGE_PROVIDER=gemini", async () => {
    process.env.FORGE_IMAGE_PROVIDER = "gemini";
    process.env.GEMINI_API_KEY = "test-gemini-key";
    expect(forgeImageProvider()).toBe("gemini");

    const rasters = await generateRecraftV4Batch(prompts(2), null);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(geminiImageMock.calls).toHaveLength(2);
    expect(geminiImageMock.calls[0].model).toBe(GEMINI_IMAGE_MODEL);
    expect(geminiImageMock.calls[0].config).toMatchObject({
      responseModalities: ["IMAGE"],
      imageConfig: { aspectRatio: "1:1" },
    });
    expect(rasters.every((item) => item.png.toString() === "fake-raster-bytes")).toBe(true);
  });

  it("lanza las cinco peticiones en paralelo escalonado y devuelve los rasters por slot", async () => {
    fetchMock.mockImplementation(async () => okResponse());
    const startedAt = Date.now();
    const rasters = await generateRecraftV4Batch(prompts(), "style-123");
    const elapsed = Date.now() - startedAt;

    expect(fetchMock).toHaveBeenCalledTimes(5);
    expect(elapsed).toBeGreaterThanOrEqual(220);
    expect(rasters.map((item) => item.slot)).toEqual([0, 1, 2, 3, 4]);
    expect(rasters.every((item) => item.png.toString() === "fake-raster-bytes")).toBe(true);

    const bodies = fetchMock.mock.calls.map((call) => JSON.parse(String((call[1] as RequestInit).body)));
    expect(bodies.every((body) => body.model === RECRAFT_V4_MODEL)).toBe(true);
    expect(bodies.every((body) => body.style_id === undefined && body.style_match === undefined)).toBe(true);
    expect(bodies.every((body) => body.n === 1)).toBe(true);
  });

  it("propaga un 502 limpio con el detalle de Recraft", async () => {
    fetchMock.mockImplementation(async () => new Response("upstream overloaded", { status: 502 }));
    await expect(generateRecraftV4Batch(prompts(1), "style-123")).rejects.toBeInstanceOf(RecraftV4Error);
    await expect(generateRecraftV4Batch(prompts(1), "style-123")).rejects.toMatchObject({
      status: 502,
      detail: "upstream overloaded",
    });
  });

  it("falla si la respuesta no trae imagen utilizable", async () => {
    fetchMock.mockImplementation(async () => new Response(JSON.stringify({ data: [{}] }), { status: 200 }));
    await expect(generateRecraftV4Batch(prompts(1), "style-123")).rejects.toMatchObject({
      name: "RecraftV4Error",
    });
  });

  it("exige RECRAFT_API_KEY antes de llamar a la red", async () => {
    delete process.env.RECRAFT_API_KEY;
    await expect(generateRecraftV4Batch(prompts(1), "style-123")).rejects.toMatchObject({
      status: 0,
      detail: "RECRAFT_API_KEY no configurada",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("resuelve el style_id por escuela desde el entorno", () => {
    expect(recraftV4StyleId("TRADICIONAL")).toBeNull();
    process.env.RECRAFT_STYLE_TRADICIONAL = "style-alias";
    expect(recraftV4StyleId("TRADICIONAL")).toBe("style-alias");
    process.env.RECRAFT_STYLE_V4_TRADICIONAL = "style-tradicional";
    expect(recraftV4StyleId("TRADICIONAL")).toBe("style-tradicional");
    expect(recraftV4StyleId("HERALDICO")).toBeNull();
  });

  it("rechaza más de cinco propuestas por sesión", async () => {
    const oversized = [...prompts(), ...prompts(1)];
    await expect(generateRecraftV4Batch(oversized, "style-123")).rejects.toMatchObject({
      status: 0,
      detail: "máximo cinco propuestas por sesión",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
