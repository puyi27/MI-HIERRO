import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  RECRAFT_V4_MODEL,
  RecraftV4Error,
  buildRecraftV4Body,
  generateRecraftV4Batch,
  recraftV4StyleId,
} from "@/lib/ai/recraftV4Client";
import type { RecraftPromptInput } from "@/lib/ai/recraftV4Client";
import { V3_ARCHETYPES } from "@/types/forgeV3";

const fetchMock = vi.fn();

vi.stubGlobal("fetch", fetchMock);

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
  process.env.RECRAFT_API_KEY = "test-recraft-key";
  delete process.env.RECRAFT_STYLE_V4_TRADICIONAL;
  delete process.env.RECRAFT_STYLE_V4_MONOGRAMA;
  delete process.env.RECRAFT_STYLE_V4_HERALDICO;
  delete process.env.RECRAFT_STYLE_V4_GEOMETRICO;
  delete process.env.RECRAFT_STYLE_TRADICIONAL;
  delete process.env.RECRAFT_STYLE_MONOGRAMA;
  delete process.env.RECRAFT_STYLE_HERALDICO;
  delete process.env.RECRAFT_STYLE_GEOMETRICO;
});

describe("cliente Recraft V4", () => {
  it("construye un payload V4 puro sin parámetros exclusivos de V3", () => {
    const body = buildRecraftV4Body("forged monogram", "style-123");
    const keys = Object.keys(body);
    expect(body.model).toBe(RECRAFT_V4_MODEL);
    expect(body.style_match).toBe("precise");
    expect(body.size).toBe("1024x1024");
    expect(body.response_format).toBe("b64_json");
    expect(body.controls.colors[0].rgb).toEqual([0, 0, 0]);
    expect(body.controls.background_color.rgb).toEqual([255, 255, 255]);
    for (const forbidden of ["style", "negative_prompt", "text_layout", "artistic_level", "style_reference_urls"]) {
      expect(keys).not.toContain(forbidden);
    }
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
    expect(bodies.every((body) => body.style_id === "style-123")).toBe(true);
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
