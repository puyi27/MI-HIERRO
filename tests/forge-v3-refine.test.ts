import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildTransparentMask } from "@/lib/ai/recraft";
import { putJobContext, putRender, resetMemoryJobStore, saveJob } from "@/lib/forge/jobStore";
import { resetMemoryRefineQuota } from "@/lib/forge/refineQuota";
import { resetMemorySemanticCache } from "@/lib/forge/semanticCache";
import { resetMemoryRateLimit } from "@/lib/security/rate-limit";
import type { ForgeProposalV3, ForgeJobContextV3 } from "@/types/forgeV3";

delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;
delete process.env.DATABASE_URL;

const { POST } = await import("@/app/api/forge/refine/route");
const { GET: getPreview } = await import("@/app/api/forge/preview/[renderId]/route");

const CROSS = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#FFFFFF"/><rect x="482" y="150" width="60" height="724" fill="#000000"/><rect x="150" y="482" width="724" height="60" fill="#000000"/></svg>`;

interface CapturedCall {
  url: string;
  headers: Record<string, string>;
  form: FormData;
}

let calls: CapturedCall[] = [];
let png: Buffer;

function request(body: unknown): Request {
  return new Request("http://localhost:3000/api/forge/refine", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function proposalFor(jobId: string): ForgeProposalV3 {
  return {
    renderId: `${jobId}-r0`,
    slot: 0,
    archetype: "ARQ_CORONA_GANADERA",
    archetypeLabel: "Monolito coronado",
    previewUrl: `/api/forge/preview/${jobId}-r0`,
    scores: { legibility: 80, balance: 78, forgeability: 82 },
    forgeabilityIndex: 82,
  };
}

function contextFor(jobId: string): ForgeJobContextV3 {
  return {
    jobId,
    initials: "AB",
    profile: "GANADERIA_BRAVA",
    useCase: "FORJA_FISICA",
    school: "TRADICIONAL",
    architecture: "MAESTRO_AUTO",
    finial: "CORONA",
    strokeCharacter: "EQUILIBRADO",
  };
}

async function seedJob(jobId: string, options: { finial?: string; status?: "COMPLETED" | "FORGING" } = {}): Promise<ForgeProposalV3> {
  const proposal = proposalFor(jobId);
  await saveJob({
    jobId,
    status: options.status ?? "COMPLETED",
    events: [],
    proposals: [proposal],
    adaptedNote: false,
    createdAt: 1,
    updatedAt: 1,
  });
  await putJobContext({ ...contextFor(jobId), finial: (options.finial ?? "CORONA") as ForgeJobContextV3["finial"] });
  const mask = await buildTransparentMask(png);
  await putRender(`${jobId}-r0`, mask.toString("base64"));
  return proposal;
}

beforeEach(async () => {
  calls = [];
  resetMemoryJobStore();
  resetMemoryRefineQuota();
  resetMemorySemanticCache();
  resetMemoryRateLimit();
  delete process.env.FORGE_KILL_SWITCH;
  delete process.env.RECRAFT_REFINE_MODEL;
  delete process.env.DATABASE_URL;
  process.env.RECRAFT_API_KEY = "test-recraft-key";
  process.env.RECRAFT_STYLE_V4_TRADICIONAL = "v4-tradicional";
  process.env.RECRAFT_STYLE_V3_TRADICIONAL = "v3-tradicional";
  png = await sharp(Buffer.from(CROSS)).png().toBuffer();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const form = init?.body instanceof FormData ? init.body : new FormData();
      const rawHeaders = new Headers(init?.headers);
      const headers: Record<string, string> = {};
      rawHeaders.forEach((v, k) => {
        headers[k.toLowerCase()] = v;
      });
      calls.push({ url: String(input), headers, form });
      return new Response(JSON.stringify({ data: [{ b64_json: png.toString("base64") }] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.RECRAFT_API_KEY;
  delete process.env.RECRAFT_STYLE_V4_TRADICIONAL;
  delete process.env.RECRAFT_STYLE_V3_TRADICIONAL;
});

describe("POST /api/forge/refine", () => {
  it("envía THINNER a imageToImage con recraftv4_1 sin parámetros de estilo V3 ni V4", async () => {
    const jobId = "job-refine-0001";
    const proposal = await seedJob(jobId);
    process.env.RECRAFT_REFINE_MODEL = "recraftv4_1";

    const response = await POST(request({ jobId, renderId: proposal.renderId, action: "THINNER" }));
    expect(response.status).toBe(200);
    const text = await response.text();
    for (const forbidden of ["<svg", "<path", "image/svg+xml", "base64", "data:image"]) {
      expect(text).not.toContain(forbidden);
    }

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://external.api.recraft.ai/v1/images/imageToImage");
    expect(calls[0].headers["content-type"]).toBeUndefined();
    expect(calls[0].form.get("model")).toBe("recraftv4_1");
    expect(calls[0].form.get("style_id")).toBeNull();
    expect(calls[0].form.get("style_match")).toBeNull();
    const strength = Number(calls[0].form.get("strength"));
    expect(strength).toBeGreaterThanOrEqual(0.32);
    expect(strength).toBeLessThanOrEqual(0.42);
    expect(calls[0].form.get("negative_prompt")).toBeNull();
    expect(calls[0].form.get("text_layout")).toBeNull();
    expect(calls[0].form.get("artistic_level")).toBeNull();
    expect(String(calls[0].form.get("prompt"))).toContain('"AB"');
    expect(JSON.parse(String(calls[0].form.get("controls")))).toEqual({
      colors: [{ rgb: [0, 0, 0] }],
      background_color: { rgb: [255, 255, 255] },
    });
    const uploadedImage = calls[0].form.get("image");
    expect(uploadedImage).toBeInstanceOf(Blob);
    expect((uploadedImage as Blob).size).toBeGreaterThan(100);

    const payload = JSON.parse(text) as { renderId: string; previewUrl: string; remaining: number };
    expect(payload.renderId).toBe(`${jobId}-u1`);
    expect(payload.previewUrl).toBe(`/api/forge/preview/${jobId}-u1`);
    expect(payload.remaining).toBe(0);

    const preview = await getPreview(new Request("http://localhost:3000"), {
      params: Promise.resolve({ renderId: payload.renderId }),
    });
    expect(preview.status).toBe(200);
    expect(preview.headers.get("Content-Type")).toBe("image/png");
    const buffer = Buffer.from(await preview.arrayBuffer());
    expect((await sharp(buffer).metadata()).width).toBe(720);
    expect(buffer.toString("utf8")).not.toContain("<svg");
  });

  it("usa style_id V3 y negative_prompt en imageToImage solo si el modelo configurado es recraftv3", async () => {
    const jobId = "job-refine-0001b";
    const proposal = await seedJob(jobId);
    process.env.RECRAFT_REFINE_MODEL = "recraftv3";

    const response = await POST(request({ jobId, renderId: proposal.renderId, action: "CLEANER" }));
    expect(response.status).toBe(200);

    expect(calls[0].url).toBe("https://external.api.recraft.ai/v1/images/imageToImage");
    expect(calls[0].form.get("model")).toBe("recraftv3");
    expect(calls[0].form.get("style_id")).toBe("v3-tradicional");
    expect(calls[0].form.get("style_match")).toBeNull();
    expect(calls[0].form.get("negative_prompt")).toBe(
      "photorealistic photo, bull head, horned animal, bullfighter, western american lettering, gradient, bevel, drop shadow, texture, engraving, grid, catalogue number, extra letters, mirrored initials, three-dimensional rendering, colour",
    );
  });

  it("envía ADD_CROSS a inpaint solo con recraftv3, negative_prompt y máscara binaria", async () => {
    const jobId = "job-refine-0002";
    const proposal = await seedJob(jobId);

    const response = await POST(request({ jobId, renderId: proposal.renderId, action: "ADD_CROSS" }));
    expect(response.status).toBe(200);

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://external.api.recraft.ai/v1/images/inpaint");
    expect(calls[0].headers["content-type"]).toBeUndefined();
    expect(calls[0].form.get("model")).toBe("recraftv3");
    expect(calls[0].form.get("style_id")).toBe("v3-tradicional");
    expect(typeof calls[0].form.get("negative_prompt")).toBe("string");
    expect(String(calls[0].form.get("negative_prompt")).length).toBeGreaterThan(20);
    expect(calls[0].form.get("style_match")).toBeNull();
    expect(calls[0].form.get("controls")).toBeNull();
    expect(calls[0].form.get("strength")).toBeNull();

    const maskBlob = calls[0].form.get("mask") as Blob;
    expect(maskBlob).toBeInstanceOf(Blob);
    const maskBuffer = Buffer.from(await maskBlob.arrayBuffer());
    const { data, info } = await sharp(maskBuffer).greyscale().raw().toBuffer({ resolveWithObject: true });
    expect(info.width).toBe(1024);
    expect(info.height).toBe(1024);
    const values = new Set<number>(Array.from(data));
    expect(Array.from(values).sort((left, right) => left - right)).toEqual([0, 255]);
  });

  it("usa la franja inferior al quitar un remate de espuela", async () => {
    const jobId = "job-refine-0003";
    const proposal = await seedJob(jobId, { finial: "ESPUELA" });

    const response = await POST(request({ jobId, renderId: proposal.renderId, action: "REMOVE_FINIAL" }));
    expect(response.status).toBe(200);

    const maskBlob = calls[0].form.get("mask") as Blob;
    const maskBuffer = Buffer.from(await maskBlob.arrayBuffer());
    const { data } = await sharp(maskBuffer).greyscale().raw().toBuffer({ resolveWithObject: true });
    const lastRow = 1023 * 1024;
    expect(data[lastRow + 512]).toBe(255);
    expect(data[512 * 1024 + 512]).toBe(0);
  });

  it("envía VARIATE a variateImage sin prompt ni style_id", async () => {
    const jobId = "job-refine-0004";
    const proposal = await seedJob(jobId);

    const response = await POST(request({ jobId, renderId: proposal.renderId, action: "VARIATE" }));
    expect(response.status).toBe(200);

    expect(calls[0].url).toBe("https://external.api.recraft.ai/v1/images/variateImage");
    expect(calls[0].headers["content-type"]).toBeUndefined();
    expect(calls[0].form.get("prompt")).toBeNull();
    expect(calls[0].form.get("model")).toBeNull();
    expect(calls[0].form.get("size")).toBe("1024x1024");
    const imageBlob = calls[0].form.get("image") as Blob;
    expect(imageBlob).toBeInstanceOf(Blob);
    expect(imageBlob.type).toBe("image/png");
    expect(imageBlob.size).toBeGreaterThan(100);
  });

  it("limita a un único ajuste gratuito por sesión", async () => {
    const jobId = "job-refine-0005";
    const proposal = await seedJob(jobId);

    const first = await POST(request({ jobId, renderId: proposal.renderId, action: "THICKER" }));
    expect(first.status).toBe(200);
    const second = await POST(request({ jobId, renderId: proposal.renderId, action: "CLEANER" }));
    expect(second.status).toBe(429);
    expect(calls).toHaveLength(1);
    const text = await second.text();
    expect(text).not.toContain("<svg");
    expect(text).toContain("ajuste gratuito");
  });

  it("no consume el ajuste si falta la clave de Recraft", async () => {
    const jobId = "job-refine-0006";
    const proposal = await seedJob(jobId);
    delete process.env.RECRAFT_API_KEY;

    const blocked = await POST(request({ jobId, renderId: proposal.renderId, action: "THINNER" }));
    expect(blocked.status).toBe(502);
    expect(calls).toHaveLength(0);

    process.env.RECRAFT_API_KEY = "test-recraft-key";
    const allowed = await POST(request({ jobId, renderId: proposal.renderId, action: "THINNER" }));
    expect(allowed.status).toBe(200);
    expect(calls).toHaveLength(1);
  });

  it("devuelve el ajuste cuando Recraft falla y no quema el cupo", async () => {
    const jobId = "job-refine-0007";
    const proposal = await seedJob(jobId);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("upstream", { status: 502 })));

    const failed = await POST(request({ jobId, renderId: proposal.renderId, action: "THINNER" }));
    expect(failed.status).toBe(502);
    const text = await failed.text();
    expect(text).toContain("No se ha consumido tu ajuste");

    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ data: [{ b64_json: png.toString("base64") }] }), { status: 200 }),
      ),
    );
    const retried = await POST(request({ jobId, renderId: proposal.renderId, action: "THINNER" }));
    expect(retried.status).toBe(200);
  });

  it("respeta el Kill Switch antes de llamar a Recraft", async () => {
    const jobId = "job-refine-0008";
    const proposal = await seedJob(jobId);
    process.env.FORGE_KILL_SWITCH = "1";

    const response = await POST(request({ jobId, renderId: proposal.renderId, action: "THINNER" }));
    expect(response.status).toBe(503);
    expect(calls).toHaveLength(0);
  });

  it("rechaza cuerpos inválidos y láminas de otra forja", async () => {
    const invalid = await POST(request({ jobId: "job-refine-0009", renderId: "job-refine-0009-r0" }));
    expect(invalid.status).toBe(400);

    const jobId = "job-refine-0010";
    await seedJob(jobId);
    const foreign = await POST(request({ jobId, renderId: "job-other-0000-r0", action: "VARIATE" }));
    expect(foreign.status).toBe(400);
    expect(calls).toHaveLength(0);
  });

  it("responde 409 si la forja aún no está completada y 404 si la sesión caducó", async () => {
    const jobId = "job-refine-0011";
    const proposal = await seedJob(jobId, { status: "FORGING" });
    const pending = await POST(request({ jobId, renderId: proposal.renderId, action: "THINNER" }));
    expect(pending.status).toBe(409);

    const missing = await POST(request({ jobId: "job-refine-0012", renderId: "job-refine-0012-r0", action: "THINNER" }));
    expect(missing.status).toBe(404);
    expect(calls).toHaveLength(0);
  });
});
