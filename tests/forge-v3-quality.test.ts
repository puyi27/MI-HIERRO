import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
import { auditRasterBatchPhaseB, auditRasterPhaseA } from "@/lib/ai/qualityGate";

const visionState = vi.hoisted(() => ({
  responses: [] as string[],
  defaultResponse: "",
  calls: 0,
  models: [] as string[],
  configs: [] as Array<Record<string, unknown>>,
  imageParts: [] as number[],
  prompts: [] as string[],
  failModels: [] as string[],
  transientFailures: {} as Record<string, number>,
  failure: null as Error | null,
}));

vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = {
      generateContent: async (request: {
        model?: unknown;
        contents?: unknown;
        config?: Record<string, unknown>;
      }) => {
        const model = String(request.model ?? "");
        const callIndex = visionState.calls;
        visionState.calls += 1;
        visionState.models.push(model);
        if (request.config) visionState.configs.push(request.config);
        visionState.imageParts.push(Array.isArray(request.contents) ? request.contents.length - 1 : 0);
        if (Array.isArray(request.contents)) {
          const first = request.contents[0] as { text?: unknown } | undefined;
          visionState.prompts.push(String(first?.text ?? ""));
        }
        if (visionState.failModels.includes(model)) {
          throw visionState.failure ?? new Error("vision unavailable");
        }
        const transient = visionState.transientFailures[model] ?? 0;
        if (transient > 0) {
          visionState.transientFailures[model] = transient - 1;
          throw Object.assign(new Error("service unavailable"), { status: 503 });
        }
        return { text: visionState.responses[callIndex] ?? visionState.defaultResponse };
      },
    };
  },
}));

afterEach(() => {
  delete process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_VISION_MODEL;
  delete process.env.GEMINI_MODEL;
  delete process.env.GEMINI_RETRY_BACKOFF_MS;
  visionState.responses = [];
  visionState.defaultResponse = "";
  visionState.calls = 0;
  visionState.models = [];
  visionState.configs = [];
  visionState.imageParts = [];
  visionState.prompts = [];
  visionState.failModels = [];
  visionState.transientFailures = {};
  visionState.failure = null;
});

const passingResponse = JSON.stringify({
  initialsMatch: true,
  leftToRight: true,
  animalFree: true,
  threeDFree: true,
  extraTextFree: true,
  finialMatches: true,
  forgeWelded: true,
  logoFree: true,
  crownCanonical: true,
  reasons: [],
});

function phaseBAudit(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    initialsMatch: true,
    leftToRight: true,
    animalFree: true,
    threeDFree: true,
    flatBlackOnWhite: true,
    extraTextFree: true,
    finialMatches: true,
    legible: true,
    forgeWelded: true,
    logoFree: true,
    crownCanonical: true,
    muralCrownFree: true,
    finialCorrect: true,
    finialContradiction: false,
    brokenFrameFree: true,
    reasons: [],
    ...overrides,
  };
}

async function batchImages(): Promise<Buffer[]> {
  return Promise.all(Array.from({ length: 5 }, () => raster(forgedCross)));
}

async function raster(svg: string): Promise<Buffer> {
  return sharp(Buffer.from(svg)).png().toBuffer();
}

function canvas(inner: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#FFFFFF"/>${inner}</svg>`;
}

const forgedCross = canvas(
  '<rect x="482" y="150" width="60" height="724" fill="#000000"/><rect x="150" y="482" width="724" height="60" fill="#000000"/>',
);

describe("Quality Gate Fase A", () => {
  it("aprueba una cruz forjada con margen, trazo y compacidad válidos", async () => {
    const buffer = await raster(forgedCross);
    const result = await auditRasterPhaseA(buffer, { useCase: "FORJA_FISICA" });
    expect(result.phaseA.passed).toBe(true);
    expect(result.phaseA.reasons).toEqual([]);
    expect(result.phaseA.connectedComponents).toBe(1);
    expect(result.phaseA.marginBlackPixels).toBe(0);
    expect(result.phaseA.inkCoverage).toBeGreaterThan(0.06);
    expect(result.phaseA.inkCoverage).toBeLessThan(0.32);
    expect(result.phaseA.minStrokeRatio).toBeGreaterThanOrEqual(0.058);
    expect(result.phaseA.minStrokeRatio).toBeLessThanOrEqual(0.095);
    expect(result.forgeabilityIndex).toBeGreaterThanOrEqual(60);
    expect(result.forgeabilityIndex).toBeLessThanOrEqual(100);
  });

  it("rechaza un lienzo vacío por cobertura cero", async () => {
    const result = await auditRasterPhaseA(await raster(canvas("")), { useCase: "DIGITAL" });
    expect(result.phaseA.passed).toBe(false);
    expect(result.phaseA.inkCoverage).toBe(0);
    expect(result.phaseA.reasons).toContain("la lámina está vacía");
    expect(result.phaseA.reasons).toContain("cobertura de tinta por debajo del 6 %");
  });

  it("rechaza tinta dentro del margen exterior de 24 px", async () => {
    const bleed = canvas('<rect x="0" y="400" width="1024" height="80" fill="#000000"/>');
    const result = await auditRasterPhaseA(await raster(bleed), { useCase: "DIGITAL" });
    expect(result.phaseA.passed).toBe(false);
    expect(result.phaseA.marginBlackPixels).toBeGreaterThan(0);
    expect(result.phaseA.reasons).toContain("hay tinta dentro del margen exterior de 24 px");
  });

  it("rechaza un trazo demasiado fino", async () => {
    const hairline = canvas('<rect x="500" y="150" width="8" height="724" fill="#000000"/>');
    const result = await auditRasterPhaseA(await raster(hairline), { useCase: "FORJA_FISICA" });
    expect(result.phaseA.passed).toBe(false);
    expect(result.phaseA.minStrokeRatio).toBeLessThan(0.058);
    expect(result.phaseA.reasons).toContain("trazo por debajo del mínimo forjable");
  });

  it("rechaza coberturas de tinta de escudo por encima del 38 %", async () => {
    const heavy = canvas('<rect x="150" y="150" width="724" height="724" fill="#000000"/>');
    const result = await auditRasterPhaseA(await raster(heavy), { useCase: "FORJA_FISICA" });
    expect(result.phaseA.passed).toBe(false);
    expect(result.phaseA.inkCoverage).toBeGreaterThan(0.38);
    expect(result.phaseA.reasons).toContain("cobertura de tinta por encima del 38 % (marco o escudo pesado)");
  });

  it("aprueba una marca esbelta de tres letras cuando el grosor relativo al alto del hierro es forjable", async () => {
    const slenderLetters = canvas(
      '<rect x="180" y="210" width="44" height="600" fill="#000000"/><rect x="490" y="210" width="44" height="600" fill="#000000"/><rect x="800" y="210" width="44" height="600" fill="#000000"/><rect x="180" y="490" width="664" height="44" fill="#000000"/>',
    );
    const result = await auditRasterPhaseA(await raster(slenderLetters), { useCase: "FORJA_FISICA" });
    expect(result.phaseA.passed).toBe(true);
    expect(result.phaseA.reasons).toEqual([]);
  });

  it("rechaza más de 14 componentes conectados", async () => {
    const squares = Array.from({ length: 20 }, (_, index) => {
      const x = 120 + (index % 5) * 150;
      const y = 320 + Math.floor(index / 5) * 120;
      return `<rect x="${x}" y="${y}" width="60" height="60" fill="#000000"/>`;
    }).join("");
    const result = await auditRasterPhaseA(await raster(canvas(squares)), { useCase: "DIGITAL" });
    expect(result.phaseA.connectedComponents).toBe(20);
    expect(result.phaseA.passed).toBe(false);
    expect(result.phaseA.reasons).toContain("demasiados componentes conectados");
  });
});

describe("Quality Gate Fase B", () => {
  it("hace una llamada de visión por lámina con un objeto plano y 512 tokens", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = passingResponse;
    const result = await auditRasterBatchPhaseB({
      images: await batchImages(),
      initials: "AB",
      finial: "NONE",
    });
    expect(visionState.calls).toBe(5);
    expect(visionState.imageParts).toEqual([1, 1, 1, 1, 1]);
    expect(visionState.configs[0].maxOutputTokens).toBe(512);
    expect(visionState.configs[0].responseMimeType).toBe("application/json");
    expect(result?.total).toBe(5);
    expect(result?.passedCount).toBe(5);
  });

  it("usa gemini-3.5-flash-lite por defecto y no envía thinkingConfig a modelos 3.x", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = passingResponse;
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const result = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AB",
      finial: "NONE",
    });
    const log = info.mock.calls.map((call) => String(call[0])).join(" ");
    info.mockRestore();
    expect(visionState.models).toEqual(["gemini-3.5-flash-lite"]);
    expect(visionState.configs[0].thinkingConfig).toBeUndefined();
    expect(result?.passed).toBe(true);
    expect(log).toContain("[forge-gate]");
    expect(log).toContain("model=gemini-3.5-flash-lite status=ok passed=1/1 audited=1/1");
  });

  it("prioriza gemini-flash-lite-latest antes de chocar con los modelos 3.x", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.failModels = ["gemini-3.5-flash-lite"];
    visionState.defaultResponse = passingResponse;
    const result = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AB",
      finial: "NONE",
    });
    expect(visionState.models).toEqual(["gemini-3.5-flash-lite", "gemini-flash-lite-latest"]);
    expect(result?.passed).toBe(true);
  });

  it("cae al modelo general si los dos ligeros fallan y registra el motivo sin secretos", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.failModels = ["gemini-3.5-flash-lite", "gemini-flash-lite-latest"];
    visionState.failure = Object.assign(
      new Error("404 api_key SECRETVALUE123456 model not found"),
      { status: 404 },
    );
    visionState.defaultResponse = passingResponse;
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const result = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AB",
      finial: "NONE",
    });
    const log = info.mock.calls.map((call) => String(call[0])).join(" ");
    info.mockRestore();
    expect(visionState.models).toEqual([
      "gemini-3.5-flash-lite",
      "gemini-flash-lite-latest",
      "gemini-3.5-flash",
    ]);
    expect(result?.passed).toBe(true);
    expect(log).toContain("model=gemini-3.5-flash status=ok");
    expect(log).not.toContain("SECRETVALUE");
  });

  it("reintenta el mismo modelo ante un 503 antes de pasar al respaldo", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_RETRY_BACKOFF_MS = "0";
    visionState.transientFailures = { "gemini-3.5-flash-lite": 1 };
    visionState.defaultResponse = passingResponse;
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const result = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AB",
      finial: "NONE",
    });
    const log = info.mock.calls.map((call) => String(call[0])).join(" ");
    info.mockRestore();
    expect(visionState.models).toEqual(["gemini-3.5-flash-lite", "gemini-3.5-flash-lite"]);
    expect(result?.passed).toBe(true);
    expect(log).toContain("status=ok");
    expect(log).not.toContain("status=failed");
  });

  it("aísla el fallo de parseo de una lámina sin dejar sin auditar las otras cuatro", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = passingResponse;
    visionState.responses = [passingResponse, "", passingResponse, passingResponse, passingResponse];
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const result = await auditRasterBatchPhaseB({
      images: await batchImages(),
      initials: "AB",
      finial: "NONE",
    });
    const log = info.mock.calls.map((call) => String(call[0])).join(" ");
    info.mockRestore();
    expect(visionState.calls).toBe(5);
    expect(result?.total).toBe(5);
    expect(result?.passedCount).toBe(5);
    expect(result?.items[1].softFlags).toContain("not_audited");
    expect(result?.items.filter((item) => !item.softFlags.includes("not_audited"))).toHaveLength(4);
    expect(log).toContain("status=ok");
    expect(log).toContain("audited=4/5");
  });

  it("audita por lámina y solo marca la que suspende un criterio crítico", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = passingResponse;
    visionState.responses = [
      JSON.stringify(phaseBAudit({ index: 0 })),
      JSON.stringify(phaseBAudit({ index: 1 })),
      JSON.stringify(phaseBAudit({ index: 2, logoFree: false, reasons: ["escudo macizo en la tercera lámina"] })),
      JSON.stringify(phaseBAudit({ index: 3 })),
      JSON.stringify(phaseBAudit({ index: 4 })),
    ];
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const result = await auditRasterBatchPhaseB({
      images: await batchImages(),
      initials: "AB",
      finial: "NONE",
    });
    const log = info.mock.calls.map((call) => String(call[0])).join(" ");
    info.mockRestore();
    expect(visionState.calls).toBe(5);
    expect(result?.passedCount).toBe(4);
    expect(result?.total).toBe(5);
    expect(result?.items.map((item) => item.passed)).toEqual([true, true, false, true, true]);
    expect(result?.items[2].failedFlags).toEqual(["logo"]);
    expect(result?.items[2].reasons).toContain("escudo macizo en la tercera lámina");
    expect(result?.passed).toBe(false);
    expect(log).toContain("status=ok passed=4/5");
    expect(log).toContain("failed=");
    expect(log).toContain("#2:logo");
  });

  it("rechaza de forma dura una corona mural o almenada", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = JSON.stringify(
      phaseBAudit({ muralCrownFree: false, reason: "corona mural con almenas de castillo" }),
    );
    const result = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AB",
      finial: "CORONA",
    });
    expect(result?.items[0].criticalPass).toBe(false);
    expect(result?.items[0].failedFlags).toEqual(["mural_crown"]);
    expect(result?.items[0].reasons).toContain("corona mural con almenas de castillo");
    expect(result?.passedCount).toBe(0);
  });

  it("rechaza de forma dura el remate contrario al CRUZ pedido", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = JSON.stringify(
      phaseBAudit({ finialCorrect: false, finialContradiction: true, reason: "corona dibujada en lugar de cruz" }),
    );
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const result = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AB",
      finial: "CRUZ",
    });
    info.mockRestore();
    expect(result?.items[0].criticalPass).toBe(false);
    expect(result?.items[0].failedFlags).toEqual(["finial_contradiction"]);
    expect(result?.items[0].passed).toBe(false);
    expect(visionState.prompts[0]).toContain("The requested finial is CRUZ");
    expect(visionState.prompts[0]).toContain("cross");
  });

  it("penaliza solo de forma blanda la ausencia de cruz en un monograma o un arco", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = JSON.stringify(
      phaseBAudit({ finialCorrect: false, reason: "monograma puro sin cruz" }),
    );
    const result = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AB",
      finial: "CRUZ",
    });
    expect(result?.items[0].criticalPass).toBe(true);
    expect(result?.items[0].failedFlags).toEqual([]);
    expect(result?.items[0].softFlags).toContain("finial_absent");
    expect(result?.items[0].score).toBe(85);
    expect(result?.passedCount).toBe(1);
  });

  it("explica a Vision que un arco abierto, una media luna o una peana de ancla no son marcos rotos", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = passingResponse;
    await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AB",
      finial: "CRUZ",
    });
    expect(visionState.prompts[0]).toContain("finialContradiction");
    expect(visionState.prompts[0]).toContain("Mark finialContradiction true only");
    expect(visionState.prompts[0]).toContain("a crescent or an intentional bottom anchor base is never a broken frame");
    expect(visionState.prompts[0]).toContain("Mark finialCorrect false only when the chosen finial is simply absent");
  });

  it("rechaza de forma dura un marco roto o asimétrico no solicitado", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = JSON.stringify(
      phaseBAudit({ brokenFrameFree: false, reason: "marco roto asimétrico" }),
    );
    const result = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AB",
      finial: "NONE",
    });
    expect(result?.items[0].failedFlags).toEqual(["broken_frame"]);
    expect(result?.passedCount).toBe(0);
  });

  it("rechaza de forma dura una letra duplicada cuando solo se pidió una", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = JSON.stringify(
      phaseBAudit({ letterDuplicationFree: false, reason: "la lámina repite la letra G" }),
    );
    const result = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "G",
      finial: "CORONA",
    });
    expect(result?.items[0].criticalPass).toBe(false);
    expect(result?.items[0].failedFlags).toEqual(["duplicate_letter"]);
    expect(result?.passedCount).toBe(0);
    expect(visionState.prompts[0]).toContain('exactly one single letter "G"');
    expect(visionState.prompts[0]).toContain('\"letterDuplicationFree\":true');
  });

  it("no marca contradicción de remate por un arco abierto bajo NONE", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = passingResponse;
    await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AB",
      finial: "NONE",
    });
    expect(visionState.prompts[0]).toContain(
      "an open structural arch or the archetype's own bottom base is never a finial contradiction",
    );
    expect(visionState.prompts[0]).toContain(
      "An open structural arch and the archetype's own bottom base are never an invented finial",
    );
  });

  it("aísla el animal ilustrado en su slot y deja intactas las otras cuatro láminas", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = passingResponse;
    visionState.responses = [
      JSON.stringify(phaseBAudit({ index: 0 })),
      JSON.stringify(phaseBAudit({ index: 1 })),
      JSON.stringify(phaseBAudit({ index: 2 })),
      JSON.stringify(phaseBAudit({ index: 3, animalFree: false, reasons: ["cabeza de toro ilustrada"] })),
      JSON.stringify(phaseBAudit({ index: 4 })),
    ];
    const result = await auditRasterBatchPhaseB({
      images: await batchImages(),
      initials: "AB",
      finial: "NONE",
    });
    expect(result?.items[3].passed).toBe(false);
    expect(result?.items[3].criticalPass).toBe(false);
    expect(result?.items[3].failedFlags).toEqual(["animal"]);
    expect(result?.items.filter((item) => item.passed)).toHaveLength(4);
    expect(result?.passedCount).toBe(4);
  });

  it("entrega un monograma apilado con leftToRight y OCR en duda blanda", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = JSON.stringify(
      phaseBAudit({
        index: 0,
        leftToRight: false,
        initialsMatch: false,
        reasons: ["columna apilada con ligadura dudosa"],
      }),
    );
    const result = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AB",
      finial: "NONE",
    });
    expect(result?.passed).toBe(true);
    expect(result?.passedCount).toBe(1);
    expect(result?.items[0].passed).toBe(true);
    expect(result?.items[0].criticalPass).toBe(true);
    expect(result?.items[0].initialsReadable).toBe(false);
    expect(result?.items[0].softFlags).toEqual(expect.arrayContaining(["non_ltr", "initials_mismatch"]));
    expect(result?.items[0].score).toBeLessThan(100);
    expect(result?.reasons).toContain("columna apilada con ligadura dudosa");
  });

  it("rechaza de forma dura el color, el 3D y el garabato ilegible", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = passingResponse;
    visionState.responses = [
      JSON.stringify(phaseBAudit({ index: 0, flatBlackOnWhite: false, reasons: ["degradado dorado"] })),
      JSON.stringify(phaseBAudit({ index: 1, threeDFree: false, reasons: ["bisel"] })),
      JSON.stringify(phaseBAudit({ index: 2, legible: false, reasons: ["garabato corrupto"] })),
      JSON.stringify(phaseBAudit({ index: 3 })),
    ];
    const result = await auditRasterBatchPhaseB({
      images: [
        await raster(forgedCross),
        await raster(forgedCross),
        await raster(forgedCross),
        await raster(forgedCross),
      ],
      initials: "AB",
      finial: "NONE",
    });
    expect(result?.items[0].failedFlags).toEqual(["not_flat"]);
    expect(result?.items[1].failedFlags).toEqual(["not_flat"]);
    expect(result?.items[2].failedFlags).toEqual(["illegible"]);
    expect(result?.items[3].passed).toBe(true);
    expect(result?.passedCount).toBe(1);
  });

  it("acepta una auditoría envuelta en vallas markdown", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = "```json\n" + passingResponse + "\n```";
    const result = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AB",
      finial: "NONE",
    });
    expect(visionState.calls).toBe(1);
    expect(result?.passed).toBe(true);
  });

  it("acepta un objeto envuelto en el contenedor items", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = JSON.stringify({ items: [phaseBAudit({ logoFree: false })] });
    const result = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AB",
      finial: "NONE",
    });
    expect(result?.items[0].passed).toBe(false);
    expect(result?.items[0].failedFlags).toEqual(["logo"]);
  });

  it("recorre toda la cadena de respaldo cuando los modelos devuelven 503", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_RETRY_BACKOFF_MS = "0";
    visionState.transientFailures = {
      "gemini-3.5-flash-lite": 2,
      "gemini-flash-lite-latest": 2,
      "gemini-3.5-flash": 2,
    };
    visionState.defaultResponse = passingResponse;
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const result = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AB",
      finial: "NONE",
    });
    const log = info.mock.calls.map((call) => String(call[0])).join(" ");
    info.mockRestore();
    expect(visionState.models).toEqual([
      "gemini-3.5-flash-lite",
      "gemini-3.5-flash-lite",
      "gemini-flash-lite-latest",
      "gemini-flash-lite-latest",
      "gemini-3.5-flash",
      "gemini-3.5-flash",
      "gemini-3.7-flash",
    ]);
    expect(result?.passed).toBe(true);
    expect(log).toContain("model=gemini-3.7-flash status=ok");
  });

  it("incluye un fragmento sanitizado cuando el JSON no se parsea y no escala de modelo", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = '{"initialsMatch": tru token=SECRETVALUE123456';
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const result = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AB",
      finial: "NONE",
    });
    const log = info.mock.calls.map((call) => String(call[0])).join(" ");
    info.mockRestore();
    expect(result).toBeNull();
    expect(visionState.calls).toBe(1);
    expect(log).toContain("json_parse_error");
    expect(log).toContain("initialsMatch");
    expect(log).not.toContain("SECRETVALUE");
  });

  it("registra el fallo truncado a 160 caracteres cuando toda la cadena cae", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.failModels = [
      "gemini-3.5-flash-lite",
      "gemini-flash-lite-latest",
      "gemini-3.5-flash",
      "gemini-3.7-flash",
      "gemini-3.8-flash",
    ];
    visionState.failure = new Error("unavailable: " + "x".repeat(400));
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const result = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AB",
      finial: "NONE",
    });
    const log = info.mock.calls.map((call) => String(call[0])).join(" ");
    info.mockRestore();
    expect(result).toBeNull();
    expect(log).toContain("status=failed");
    expect(log).toContain("gemini-3.5-flash-lite");
    expect(log).toContain("gemini-3.7-flash");
    const reason = log.slice(log.indexOf("reason=") + "reason=".length);
    expect(reason.length).toBeLessThanOrEqual(160);
  });

  it("registra skipped cuando falta la clave o no hay imágenes", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const noKey = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AB",
      finial: "NONE",
    });
    const log = info.mock.calls.map((call) => String(call[0])).join(" ");
    info.mockRestore();
    expect(noKey).toBeNull();
    expect(visionState.calls).toBe(0);
    expect(log).toContain("status=skipped");
    expect(log).toContain("missing_api_key");
  });

  it("rechaza estética de logo deportivo o e-sports", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = JSON.stringify({
      initialsMatch: true,
      leftToRight: true,
      animalFree: true,
      threeDFree: true,
      extraTextFree: true,
      finialMatches: true,
      forgeWelded: true,
      logoFree: false,
      crownCanonical: true,
      reasons: ["estética de logo deportivo"],
    });
    const result = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AB",
      finial: "NONE",
    });
    expect(visionState.calls).toBe(1);
    expect(result?.passed).toBe(false);
    expect(result?.logoFree).toBe(false);
    expect(result?.reasons).toContain("estética de logo deportivo");
  });

  it("penaliza las letras sans-serif sin soldadura sin descartar la lámina", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = JSON.stringify({
      initialsMatch: true,
      leftToRight: true,
      animalFree: true,
      threeDFree: true,
      extraTextFree: true,
      finialMatches: true,
      forgeWelded: false,
      logoFree: true,
      crownCanonical: true,
      reasons: ["letras sans-serif sin soldadura"],
    });
    const result = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AB",
      finial: "NONE",
    });
    expect(result?.passed).toBe(true);
    expect(result?.items[0].softFlags).toContain("unwelded");
    expect(result?.items[0].score).toBeLessThan(100);
    expect(result?.forgeWelded).toBe(false);
  });

  it("penaliza una corona fuera de canon sin aniquilar la lámina", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = JSON.stringify({
      initialsMatch: true,
      leftToRight: true,
      animalFree: true,
      threeDFree: true,
      extraTextFree: true,
      finialMatches: true,
      forgeWelded: true,
      logoFree: true,
      crownCanonical: false,
      reasons: ["corona de puntas flotantes"],
    });
    const result = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AB",
      finial: "CORONA",
    });
    expect(result?.passed).toBe(true);
    expect(result?.items[0].softFlags).toContain("crown_off_canon");
    expect(result?.crownCanonical).toBe(false);
  });

  it("aprueba un hierro soldado sin estética de logo", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = passingResponse;
    const result = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AB",
      finial: "NONE",
    });
    expect(result?.passed).toBe(true);
  });

  it("instruye al auditor para aceptar escudos heráldicos abiertos cuando la escuela es HERALDICO", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = passingResponse;
    const result = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "AV",
      finial: "CORONA",
      school: "HERALDICO",
    });
    expect(result?.passed).toBe(true);
    expect(visionState.prompts[0]).toContain("HERALDICO school");
    expect(visionState.prompts[0]).toContain("open heraldic escutcheon contour");
  });

  it("instruye al auditor para aceptar aros y rombos abiertos cuando la escuela es GEOMETRICO", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.defaultResponse = passingResponse;
    const result = await auditRasterBatchPhaseB({
      images: [await raster(forgedCross)],
      initials: "RJ",
      finial: "AUTO",
      school: "GEOMETRICO",
    });
    expect(result?.passed).toBe(true);
    expect(visionState.prompts[0]).toContain("GEOMETRICO school");
    expect(visionState.prompts[0]).toContain("open circular ring");
  });

  it("no rechaza por varianza de grosor un hierro coronado con perlas flotantes pequeñas", async () => {
    const crownedWithPearls = canvas(
      '<rect x="480" y="310" width="64" height="585" fill="#000000"/>' +
        '<rect x="190" y="540" width="644" height="64" fill="#000000"/>' +
        '<circle cx="432" cy="190" r="14" fill="#000000"/>' +
        '<circle cx="512" cy="175" r="14" fill="#000000"/>' +
        '<circle cx="592" cy="190" r="14" fill="#000000"/>',
    );
    const result = await auditRasterPhaseA(await raster(crownedWithPearls), { useCase: "FORJA_FISICA" });
    expect(result.phaseA.passed).toBe(true);
    expect(result.phaseA.reasons).toEqual([]);
  });

  it("aplica las cuatro validaciones canónicas de Fase B (lettersIntact, curvesUnpierced, ornamentsIntegrated, forgeableGeometry)", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.responses = [
      JSON.stringify(phaseBAudit({ lettersIntact: false })),
      JSON.stringify(phaseBAudit({ curvesUnpierced: false })),
      JSON.stringify(phaseBAudit({ ornamentsIntegrated: false })),
      JSON.stringify(phaseBAudit({ forgeableGeometry: false })),
      JSON.stringify(phaseBAudit()),
    ];
    const result = await auditRasterBatchPhaseB({
      images: await batchImages(),
      initials: "MS",
      finial: "CORONA",
      school: "TRADICIONAL",
    });
    expect(visionState.prompts[0]).toContain("lettersIntact");
    expect(visionState.prompts[0]).toContain("curvesUnpierced");
    expect(visionState.prompts[0]).toContain("ornamentsIntegrated");
    expect(visionState.prompts[0]).toContain("forgeableGeometry");
    expect(visionState.configs[0].maxOutputTokens).toBe(512);
    expect(visionState.models[0]).toBe("gemini-3.5-flash-lite");

    expect(result?.items[0].failedFlags).toContain("amputated_or_stacked_letter");
    expect(result?.items[0].passed).toBe(false);
    expect(result?.items[1].failedFlags).toContain("pierced_curve");
    expect(result?.items[1].passed).toBe(false);
    expect(result?.items[2].failedFlags).toContain("ornament_disconnected_or_off_canon");
    expect(result?.items[2].passed).toBe(false);
    expect(result?.items[3].failedFlags).toContain("unforgeable_micro_geometry");
    expect(result?.items[3].passed).toBe(false);
    expect(result?.items[4].passed).toBe(true);
    expect(result?.passedCount).toBe(1);
  });

  it("exige coincidencia estricta de exactInitialsRead en Fase B y tolera espacios/signos", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    visionState.responses = [
      JSON.stringify({ ...phaseBAudit(), exactInitialsRead: "AC" }),
      JSON.stringify({ ...phaseBAudit(), exactInitialsRead: "C" }),
      JSON.stringify({ ...phaseBAudit(), exactInitialsRead: "C E" }),
      JSON.stringify({ ...phaseBAudit(), exactInitialsRead: "c-e" }),
      JSON.stringify({ ...phaseBAudit(), exactInitialsRead: "CE" }),
    ];
    const result = await auditRasterBatchPhaseB({
      images: await batchImages(),
      initials: "CE",
      finial: "AUTO",
      school: "TRADICIONAL",
    });
    expect(visionState.prompts[0]).toContain("exactInitialsRead");
    expect(visionState.prompts[0]).toContain("STEP 1 (BLIND LETTER TRANSCRIPTION");
    expect(visionState.prompts[0].indexOf("STEP 1 (BLIND LETTER TRANSCRIPTION")).toBeLessThan(
      visionState.prompts[0].indexOf("STEP 2 (STRUCTURAL AUDIT)"),
    );
    expect(result?.items[0].passed).toBe(false);
    expect(result?.items[0].initialsReadable).toBe(false);
    expect(result?.items[0].failedFlags).toContain("wrong_or_missing_letter");
    expect(result?.items[1].passed).toBe(false);
    expect(result?.items[1].failedFlags).toContain("wrong_or_missing_letter");
    expect(result?.items[2].passed).toBe(true);
    expect(result?.items[3].passed).toBe(true);
    expect(result?.items[4].passed).toBe(true);
    expect(result?.initialsMatch).toBe(false);
    expect(result?.passedCount).toBe(3);

    visionState.calls = 0;
    visionState.responses = [JSON.stringify({ ...phaseBAudit(), exactInitialsRead: "" })];
    const blindEmpty = await auditRasterBatchPhaseB({
      images: (await batchImages()).slice(0, 1),
      initials: "J",
      finial: "AUTO",
      school: "TRADICIONAL",
    });
    expect(blindEmpty?.items[0].passed).toBe(false);
    expect(blindEmpty?.items[0].initialsReadable).toBe(false);
    expect(blindEmpty?.items[0].failedFlags).toContain("wrong_or_missing_letter");
  });
});
