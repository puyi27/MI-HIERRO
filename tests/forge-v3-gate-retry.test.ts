import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetMemoryJobStore } from "@/lib/forge/jobStore";
import { resetMemorySemanticCache } from "@/lib/forge/semanticCache";
import { resetMemoryRateLimit } from "@/lib/security/rate-limit";

const gateState = vi.hoisted(() => ({
  batches: [] as number[],
  retryPasses: true,
  borderline: false,
  unweldedSlot0: false,
  severeFlag: null as string | null,
  borderlineFlag: null as string | null,
}));

vi.mock("@/lib/ai/qualityGate", () => ({
  auditRasterPhaseA: async () => ({
    phaseA: {
      passed: true,
      inkCoverage: 0.2,
      connectedComponents: 1,
      marginBlackPixels: 0,
      minStrokeRatio: 0.06,
      maxStrokeVariance: 1,
      reasons: [],
    },
    forgeabilityIndex: 74,
    bbox: { left: 100, top: 100, right: 900, bottom: 900 },
  }),
  auditRasterBatchPhaseB: async (input: { images: Buffer[] }) => {
    gateState.batches.push(input.images.length);
    const firstPass = gateState.batches.length === 1;
    const items = input.images.map((_, index) => {
      if (gateState.unweldedSlot0) {
        const unwelded = firstPass && index === 0;
        return {
          index,
          passed: true,
          criticalPass: true,
          initialsReadable: true,
          score: unwelded ? 85 : 95,
          failedFlags: [],
          softFlags: unwelded ? ["unwelded"] : [],
          reasons: unwelded ? ["plain separate text"] : [],
        };
      }
      const passed = firstPass ? index !== 2 : gateState.retryPasses;
      const failedFlags = passed
        ? []
        : gateState.severeFlag
          ? [gateState.severeFlag]
          : gateState.borderline
            ? [gateState.borderlineFlag ?? "finial_contradiction"]
            : ["animal"];
      return {
        index,
        passed,
        criticalPass: passed,
        initialsReadable: true,
        score: passed ? 90 : gateState.borderline ? 70 : 0,
        failedFlags,
        softFlags: [],
        reasons: [],
      };
    });
    const passedCount = items.filter((item) => item.passed).length;
    return {
      passed: passedCount === items.length,
      initialsMatch: true,
      leftToRight: true,
      animalFree: passedCount === items.length,
      threeDFree: true,
      extraTextFree: true,
      finialMatches: true,
      forgeWelded: true,
      logoFree: true,
      crownCanonical: true,
      reasons: [],
      items,
      passedCount,
      total: items.length,
    };
  },
}));

delete process.env.GEMINI_API_KEY;
delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;
delete process.env.FORGE_KILL_SWITCH;

const { POST } = await import("@/app/api/forge/sessions/route");

const validBody = {
  initials: "AB",
  profile: "GANADERIA_BRAVA",
  useCase: "FORJA_FISICA",
  school: "TRADICIONAL",
};

const retryBody = { ...validBody, initials: "CD" };

const forgedCross =
  '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#FFFFFF"/><rect x="482" y="150" width="60" height="724" fill="#000000"/><rect x="150" y="482" width="724" height="60" fill="#000000"/></svg>';

function sessionRequest(body: unknown = validBody): Request {
  return new Request("http://localhost:3000/api/forge/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function runSession(body: unknown = validBody) {
  const png = await sharp(Buffer.from(forgedCross)).png().toBuffer();
  const fetchMock = vi.fn(
    async () =>
      new Response(JSON.stringify({ data: [{ b64_json: png.toString("base64") }] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
  );
  vi.stubGlobal("fetch", fetchMock);
  const response = await POST(sessionRequest(body));
  const text = await response.text();
  const events = text
    .split("\n\n")
    .filter(Boolean)
    .map((block) => JSON.parse(block.split("\n").find((line) => line.startsWith("data: "))!.slice(6)));
  return { events, fetchMock };
}

beforeEach(() => {
  vi.unstubAllGlobals();
  resetMemoryJobStore();
  resetMemorySemanticCache();
  resetMemoryRateLimit();
  gateState.batches = [];
  gateState.retryPasses = true;
  gateState.borderline = false;
  gateState.unweldedSlot0 = false;
  gateState.severeFlag = null;
  gateState.borderlineFlag = null;
  process.env.RECRAFT_STYLE_V4_TRADICIONAL = "style-test";
  process.env.RECRAFT_API_KEY = "test-key";
});

describe("reintento selectivo del Quality Gate", () => {
  it("regenera solo el slot suspendido y entrega las cinco láminas", async () => {
    const { events, fetchMock } = await runSession();
    const retries = events.filter((event) => event.type === "retrying");
    const completed = events.at(-1);

    expect(fetchMock).toHaveBeenCalledTimes(6);
    expect(gateState.batches).toEqual([5, 1]);
    expect(retries).toHaveLength(1);
    expect(retries[0].slot).toBe(2);
    expect(completed.type).toBe("completed");
    expect(completed.proposals.map((proposal: { slot: number }) => proposal.slot)).toEqual([0, 1, 2, 3, 4]);
  });

  it("entrega las cuatro láminas limpias cuando el reintento vuelve a suspender", async () => {
    gateState.retryPasses = false;
    const { events, fetchMock } = await runSession(retryBody);
    const completed = events.at(-1);

    expect(fetchMock).toHaveBeenCalledTimes(6);
    expect(gateState.batches).toEqual([5, 1]);
    expect(events.some((event) => event.type === "failed")).toBe(false);
    expect(completed.type).toBe("completed");
    expect(completed.proposals.map((proposal: { slot: number }) => proposal.slot)).toEqual([0, 1, 3, 4]);
    const audits = events.filter((event) => event.type === "auditing");
    expect(audits.at(-1).passed).toBe(4);
  });

  it("rescata la mejor lámina fronteriza y entrega las cinco completas", async () => {
    gateState.borderline = true;
    const { events, fetchMock } = await runSession(retryBody);
    const completed = events.at(-1);

    expect(fetchMock).toHaveBeenCalledTimes(6);
    expect(gateState.batches).toEqual([5, 1]);
    expect(events.some((event) => event.type === "failed")).toBe(false);
    expect(completed.type).toBe("completed");
    expect(completed.proposals.map((proposal: { slot: number }) => proposal.slot)).toEqual([0, 1, 2, 3, 4]);
    const audits = events.filter((event) => event.type === "auditing");
    expect(audits.at(-1).passed).toBe(5);
  });

  it("cambia el pie de foto del hierro coronado a la cruz cuando el remate es CRUZ", async () => {
    const { events } = await runSession({ ...validBody, finial: "CRUZ" });
    const completed = events.at(-1);
    const crowned = completed.proposals.find(
      (proposal: { archetype: string }) => proposal.archetype === "ARQ_CORONA_GANADERA",
    );

    expect(crowned.archetypeLabel).toBe("Hierro con cruz tradicional");
    expect(crowned.clientReasonEs).toContain("con la cruz arriba");
    expect(crowned.clientReasonEs).not.toContain("con la corona arriba");
  });

  it("reintenta un slot unwelded con gramática positiva V4 sin perder la lámina", async () => {
    gateState.unweldedSlot0 = true;
    const { events, fetchMock } = await runSession({ ...validBody, initials: "MS" });
    const retries = events.filter((event) => event.type === "retrying");
    const completed = events.at(-1);

    expect(fetchMock).toHaveBeenCalledTimes(6);
    expect(gateState.batches).toEqual([5, 1]);
    expect(retries).toHaveLength(1);
    expect(retries[0].slot).toBe(0);
    expect(completed.type).toBe("completed");
    expect(completed.proposals).toHaveLength(5);
    const retryCall = fetchMock.mock.calls[5] as unknown[] | undefined;
    const retryInit = retryCall?.[1] as { body?: unknown } | undefined;
    const retryBodySent = JSON.parse(String(retryInit?.body ?? "{}")) as { prompt?: string };
    expect(retryBodySent.prompt).toContain("welded mid-height horizontal belt bar");
    expect(retryBodySent.prompt).not.toMatch(/\b(?:no|not|without|never|zero|avoid|none)\b/i);
  });

  it("nunca rescata fallos severos de letra amputada o curva perforada tras el reintento", async () => {
    gateState.retryPasses = false;
    gateState.severeFlag = "pierced_curve";
    const { events } = await runSession({ ...validBody, initials: "MS" });
    const completed = events.at(-1);
    expect(completed.type).toBe("completed");
    expect(completed.proposals.map((p: { slot: number }) => p.slot)).toEqual([0, 1, 3, 4]);

    resetMemoryJobStore();
    resetMemorySemanticCache();
    resetMemoryRateLimit();
    gateState.batches = [];
    gateState.severeFlag = "amputated_or_stacked_letter";
    const secondRun = await runSession({ ...validBody, initials: "MV" });
    const secondCompleted = secondRun.events.at(-1);
    expect(secondCompleted.proposals.map((p: { slot: number }) => p.slot)).toEqual([0, 1, 3, 4]);

    resetMemoryJobStore();
    resetMemorySemanticCache();
    resetMemoryRateLimit();
    gateState.batches = [];
    gateState.severeFlag = "wrong_or_missing_letter";
    const thirdRun = await runSession({ ...validBody, initials: "CE" });
    const thirdCompleted = thirdRun.events.at(-1);
    expect(thirdCompleted.proposals.map((p: { slot: number }) => p.slot)).toEqual([0, 1, 3, 4]);
  });

  it("rescata el mejor intento no severo tras reintento cuando el fallo es de ornamento desconectado", async () => {
    gateState.borderline = true;
    gateState.borderlineFlag = "ornament_disconnected_or_off_canon";
    const { events } = await runSession({ ...validBody, initials: "AB" });
    const completed = events.at(-1);
    expect(completed.type).toBe("completed");
    expect(completed.proposals).toHaveLength(5);
  });

  it("reintenta un fallo de lectura ciega wrong_or_missing_letter con prompt limpio de alta legibilidad para una inicial", async () => {
    gateState.severeFlag = "wrong_or_missing_letter";
    gateState.retryPasses = true;
    const { events, fetchMock } = await runSession({ ...validBody, initials: "J" });
    const completed = events.at(-1);
    expect(completed.type).toBe("completed");
    expect(completed.proposals).toHaveLength(5);
    expect(completed.proposals.map((p: { archetypeLabel: string }) => p.archetypeLabel)).toEqual([
      "Inicial exenta de forja",
      "Inicial en sello abierto",
      "Inicial coronada",
      "Inicial en herradura abierta",
      "Inicial sobre anclaje de yunque",
    ]);
    const retryCall = fetchMock.mock.calls[5] as unknown[] | undefined;
    const retryInit = retryCall?.[1] as { body?: unknown } | undefined;
    const retryBodySent = JSON.parse(String(retryInit?.body ?? "{}")) as { prompt?: string };
    expect(retryBodySent.prompt).toContain('single upright uppercase letter "J"');
    expect(retryBodySent.prompt).toContain("crystal-clear upright letterform silhouette");
    expect(retryBodySent.prompt).not.toMatch(/\b(?:no|not|without|never|zero|avoid|none)\b/i);
  });
});
