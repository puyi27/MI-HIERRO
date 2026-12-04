import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  GEMINI_VISION_BATCH_COST_EUR,
  RECRAFT_IMAGE_COST_EUR,
  RECRAFT_REFINE_COST_EUR,
  estimateRefineCostEur,
  estimateSessionCostEur,
  isForgeKillSwitchActive,
  recordAiTelemetry,
  recordForgeJob,
} from "@/lib/forge/forgePersistence";

beforeEach(() => {
  delete process.env.FORGE_KILL_SWITCH;
  delete process.env.DATABASE_URL;
});

afterEach(() => {
  delete process.env.FORGE_KILL_SWITCH;
});

describe("Kill Switch de la fragua", () => {
  it("se activa por variable de entorno", async () => {
    expect(await isForgeKillSwitchActive()).toBe(false);
    process.env.FORGE_KILL_SWITCH = "1";
    expect(await isForgeKillSwitchActive()).toBe(true);
  });

  it("degrada en falso sin DATABASE_URL", async () => {
    delete process.env.DATABASE_URL;
    expect(await isForgeKillSwitchActive()).toBe(false);
  });
});

describe("telemetría y persistencia", () => {
  it("no lanza sin DATABASE_URL", async () => {
    delete process.env.DATABASE_URL;
    await expect(
      recordForgeJob({
        jobId: "job-degraded-0001",
        initials: "AB",
        profile: "GANADERIA_BRAVA",
        useCase: "FORJA_FISICA",
        school: "TRADICIONAL",
        architecture: "MAESTRO_AUTO",
        finial: "AUTO",
        strokeCharacter: "EQUILIBRADO",
        blacksmithNote: "",
        status: "COMPLETED",
        archetypes: ["ARQ_CORONA_GANADERA"],
        costEur: 0.11,
        retries: 0,
        error: null,
      }),
    ).resolves.toBeUndefined();

    await expect(
      recordAiTelemetry({
        jobId: "job-degraded-0001",
        provider: "recraft",
        operation: "forge_session",
        model: "recraftv4_styles",
        status: "COMPLETED",
        latencyMs: 1200,
        costEur: 0.11,
        detail: { proposals: 5 },
      }),
    ).resolves.toBeUndefined();
  });

  it("estima el coste por imágenes y auditoría", () => {
    expect(estimateSessionCostEur({ images: 0, audited: 0 })).toBe(0);
    expect(estimateSessionCostEur({ images: 5, audited: 0 })).toBeCloseTo(5 * RECRAFT_IMAGE_COST_EUR, 6);
    expect(estimateSessionCostEur({ images: 5, audited: 1 })).toBeCloseTo(
      5 * RECRAFT_IMAGE_COST_EUR + GEMINI_VISION_BATCH_COST_EUR,
      6,
    );
    expect(estimateSessionCostEur({ images: 8, audited: 1 })).toBeGreaterThan(
      estimateSessionCostEur({ images: 5, audited: 1 }),
    );
    expect(estimateRefineCostEur()).toBe(RECRAFT_REFINE_COST_EUR);
  });
});
