import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildTransparentMask } from "@/lib/ai/recraft";
import { deleteJob, getJob, putRender, resetMemoryJobStore, saveJob } from "@/lib/forge/jobStore";
import { ADMIN_COOKIE, createAdminSession } from "@/lib/security/admin";
import { resetMemoryRateLimit } from "@/lib/security/rate-limit";
import type { ForgeJobSnapshot } from "@/types/forgeV3";
import { forgeEventSchema } from "@/types/forgeV3";

delete process.env.RECRAFT_API_KEY;
delete process.env.RECRAFT_STYLE_V4_TRADICIONAL;
delete process.env.RECRAFT_STYLE_TRADICIONAL;
delete process.env.GEMINI_API_KEY;
delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;
delete process.env.FORGE_KILL_SWITCH;

const { POST } = await import("@/app/api/forge/sessions/route");
const { GET: getSession } = await import("@/app/api/forge/sessions/[jobId]/route");
const { GET: getPreview } = await import("@/app/api/forge/preview/[renderId]/route");

const validBody = {
  initials: "AB",
  profile: "GANADERIA_BRAVA",
  useCase: "FORJA_FISICA",
  school: "TRADICIONAL",
};

function sessionRequest(body: unknown): Request {
  return new Request("http://localhost:3000/api/forge/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function snapshotWith(jobId: string): ForgeJobSnapshot {
  return {
    jobId,
    status: "COMPILING",
    events: [
      forgeEventSchema.parse({
        type: "compiling",
        jobId,
        at: 1,
        progress: 10,
        message: "Compilando",
      }),
    ],
    proposals: [],
    adaptedNote: false,
    createdAt: 1,
    updatedAt: 1,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

beforeEach(() => {
  resetMemoryJobStore();
  resetMemoryRateLimit();
  delete process.env.RECRAFT_API_KEY;
  delete process.env.RECRAFT_STYLE_V4_TRADICIONAL;
  delete process.env.RECRAFT_STYLE_TRADICIONAL;
  delete process.env.FORGE_KILL_SWITCH;
  delete process.env.FORGE_SESSION_DAILY_LIMIT;
  delete process.env.ADMIN_PASSWORD;
});

describe("sesión de forja V3 sin fuga", () => {
  it("rechaza un cuerpo inválido sin abrir stream", async () => {
    const response = await POST(sessionRequest({ initials: "A1" }));
    expect(response.status).toBe(400);
    const text = await response.text();
    expect(text).not.toContain("<svg");
    expect(text).not.toContain("<path");
  });

  it("permite forjar sin style_id cuando hay RECRAFT_API_KEY usando recraftv4_1 y devuelve 502 si falta clave", async () => {
    delete process.env.RECRAFT_STYLE_V4_TRADICIONAL;
    delete process.env.RECRAFT_API_KEY;
    const response = await POST(sessionRequest(validBody));
    expect(response.status).toBe(502);
    const text = await response.text();
    expect(text).toContain("Recraft");
    expect(text).not.toContain("<svg");
    expect(text).not.toContain("<path");
    expect(text).not.toContain("base64");
  });

  it("responde 502 limpio sin GEMINI_API_KEY cuando FORGE_IMAGE_PROVIDER=gemini", async () => {
    process.env.FORGE_IMAGE_PROVIDER = "gemini";
    delete process.env.GEMINI_API_KEY;
    const response = await POST(sessionRequest(validBody));
    delete process.env.FORGE_IMAGE_PROVIDER;
    expect(response.status).toBe(502);
    const text = await response.text();
    expect(text).toContain("Gemini");
    expect(text).not.toContain("<svg");
  });

  it("responde 502 limpio sin RECRAFT_API_KEY aunque haya style_id", async () => {
    process.env.RECRAFT_STYLE_V4_TRADICIONAL = "style-test";
    const response = await POST(sessionRequest(validBody));
    expect(response.status).toBe(502);
    const text = await response.text();
    expect(text).toContain("Recraft");
    expect(text).not.toContain("<svg");
    expect(text).not.toContain("<path");
  });

  it("respeta el Kill Switch diario antes de tocar Recraft", async () => {
    process.env.RECRAFT_STYLE_V4_TRADICIONAL = "style-test";
    process.env.FORGE_KILL_SWITCH = "1";
    const response = await POST(sessionRequest(validBody));
    expect(response.status).toBe(503);
    expect(await response.text()).toContain("pausa");
  });

  it("persiste y recupera la instantánea del job", async () => {
    await saveJob(snapshotWith("job-12345678"));
    const found = await getJob("job-12345678");
    expect(found?.status).toBe("COMPILING");
    expect(found?.events).toHaveLength(1);
    await deleteJob("job-12345678");
    expect(await getJob("job-12345678")).toBeNull();
  });

  it("devuelve 404 al consultar una sesión caducada", async () => {
    const response = await getSession(new Request("http://localhost:3000"), {
      params: Promise.resolve({ jobId: "missing-job-123" }),
    });
    expect(response.status).toBe(404);
    const text = await response.text();
    expect(text).not.toContain("<svg");
  });
});

describe("stream SSE completo", () => {
  it("emite la secuencia real y cierra con cinco propuestas raster", async () => {
    process.env.RECRAFT_STYLE_V4_TRADICIONAL = "style-test";
    process.env.RECRAFT_API_KEY = "test-key";
    const cross = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#FFFFFF"/><rect x="482" y="150" width="60" height="724" fill="#000000"/><rect x="150" y="482" width="724" height="60" fill="#000000"/></svg>`;
    const png = await sharp(Buffer.from(cross)).png().toBuffer();
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ data: [{ b64_json: png.toString("base64") }] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(sessionRequest(validBody));
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("text/event-stream");
    const text = await response.text();
    expect(text).not.toContain("<svg");
    expect(text).not.toContain("<path");
    expect(text).not.toContain("base64");

    const events = text
      .split("\n\n")
      .filter(Boolean)
      .map((block) => JSON.parse(block.split("\n").find((line) => line.startsWith("data: "))!.slice(6)));
    const types = events.map((event) => event.type);
    expect(types[0]).toBe("compiling");
    expect(types.filter((type) => type === "forging")).toHaveLength(2);
    expect(types).toContain("auditing");
    expect(types.filter((type) => type === "watermarking")).toHaveLength(5);
    expect(types.at(-1)).toBe("completed");

    const completed = events.at(-1);
    expect(completed.proposals).toHaveLength(5);
    expect(completed.adaptedNote).toBe(false);
    expect(completed.cached).toBe(false);

    const job = await getJob(completed.jobId);
    expect(job?.status).toBe("COMPLETED");
    expect(job?.proposals).toHaveLength(5);

    const preview = await getPreview(new Request("http://localhost:3000"), {
      params: Promise.resolve({ renderId: completed.proposals[0].renderId }),
    });
    expect(preview.status).toBe(200);
    const buffer = Buffer.from(await preview.arrayBuffer());
    expect((await sharp(buffer).metadata()).width).toBe(720);
  });
});

describe("referencia opcional multimodal", () => {
  const referenceCross = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#FFFFFF"/><rect x="482" y="150" width="60" height="724" fill="#000000"/><rect x="150" y="482" width="724" height="60" fill="#000000"/></svg>`;

  async function referencePng(): Promise<string> {
    return (await sharp(Buffer.from(referenceCross)).png().toBuffer()).toString("base64");
  }

  it("rechaza con 400 un MIME fuera de la whitelist", async () => {
    const response = await POST(
      sessionRequest({ ...validBody, referenceImage: { mimeType: "image/gif", dataBase64: "AAAA" } }),
    );
    expect(response.status).toBe(400);
    expect(await response.text()).toContain("JPEG, PNG o WebP");
  });

  it("rechaza con 400 unos magic bytes que no coinciden", async () => {
    const response = await POST(
      sessionRequest({
        ...validBody,
        referenceImage: {
          mimeType: "image/png",
          dataBase64: Buffer.from("not an image at all").toString("base64"),
        },
      }),
    );
    expect(response.status).toBe(400);
    expect(await response.text()).toContain("no coincide con el formato declarado");
  });

  it("rechaza con 400 una referencia de más de 2 MB", async () => {
    const oversized = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.alloc(2 * 1024 * 1024 + 16),
    ]);
    const response = await POST(
      sessionRequest({
        ...validBody,
        referenceImage: { mimeType: "image/png", dataBase64: oversized.toString("base64") },
      }),
    );
    expect(response.status).toBe(400);
    expect(await response.text()).toContain("2 MB");
  });

  it("evita la caché semántica y no filtra el base64 de la referencia", async () => {
    process.env.RECRAFT_STYLE_V4_TRADICIONAL = "style-test";
    process.env.RECRAFT_API_KEY = "test-key";
    const png = await sharp(Buffer.from(referenceCross)).png().toBuffer();
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ data: [{ b64_json: png.toString("base64") }] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const body = {
      ...validBody,
      referenceImage: { mimeType: "image/png", dataBase64: await referencePng() },
    };
    const info = vi.spyOn(console, "info").mockImplementation(() => {});

    const first = await POST(sessionRequest(body));
    expect(first.status).toBe(200);
    const firstText = await first.text();
    resetMemoryRateLimit();
    const second = await POST(sessionRequest(body));
    expect(second.status).toBe(200);
    const secondText = await second.text();
    const log = info.mock.calls.map((call) => String(call[0])).join(" ");
    info.mockRestore();

    expect(fetchMock).toHaveBeenCalledTimes(10);
    expect(firstText).toContain("\"cached\":false");
    expect(secondText).toContain("\"cached\":false");
    expect(secondText).toContain("\"type\":\"completed\"");
    expect(log).toContain("hasRef=1");
    expect(log).not.toContain(body.referenceImage.dataBase64.slice(0, 40));
  });

  it("libera el cupo si Recraft falla, permite bypass con sesión admin y respeta FORGE_SESSION_DAILY_LIMIT", async () => {
    process.env.RECRAFT_STYLE_V4_TRADICIONAL = "style-test";
    process.env.RECRAFT_API_KEY = "test-key";
    process.env.ADMIN_PASSWORD = "test-admin-password";

    const failingFetch = vi.fn(async () => new Response("upstream down", { status: 500 }));
    vi.stubGlobal("fetch", failingFetch);

    const failedFirst = await POST(
      sessionRequest({ ...validBody, initials: "QR", blacksmithNote: "fallo-cuota" }),
    );
    expect(failedFirst.status).toBe(200);
    const failedText = await failedFirst.text();
    expect(failedText).toContain("RECRAFT_UNAVAILABLE");

    const png = await sharp(Buffer.from(referenceCross)).png().toBuffer();
    const okFetch = vi.fn(
      async () =>
        new Response(JSON.stringify({ data: [{ b64_json: png.toString("base64") }] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    );
    vi.stubGlobal("fetch", okFetch);

    const retriedAfterFailure = await POST(
      sessionRequest({ ...validBody, initials: "QS", blacksmithNote: "reintento-cuota" }),
    );
    expect(retriedAfterFailure.status).toBe(200);
    expect(await retriedAfterFailure.text()).toContain("\"type\":\"completed\"");

    process.env.FORGE_SESSION_DAILY_LIMIT = "2";
    const secondAllowedByEnv = await POST(
      sessionRequest({ ...validBody, initials: "GH", blacksmithNote: "limite-env" }),
    );
    expect(secondAllowedByEnv.status).toBe(200);
    expect(await secondAllowedByEnv.text()).toContain("\"type\":\"completed\"");

    const blockedThird = await POST(sessionRequest({ ...validBody, initials: "CD" }));
    expect(blockedThird.status).toBe(429);

    const adminCookie = createAdminSession().value;
    const adminBypass = await POST(
      new Request("http://localhost:3000/api/forge/sessions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: `${ADMIN_COOKIE}=${encodeURIComponent(adminCookie)}`,
        },
        body: JSON.stringify({ ...validBody, initials: "EF", blacksmithNote: "admin-bypass" }),
      }),
    );
    expect(adminBypass.status).toBe(200);
    expect(await adminBypass.text()).toContain("\"type\":\"completed\"");
  });
});

describe("preview V3 solo raster", () => {
  it("devuelve 404 sin lámina y nunca un SVG", async () => {
    const response = await getPreview(new Request("http://localhost:3000"), {
      params: Promise.resolve({ renderId: "missing-render-123" }),
    });
    expect(response.status).toBe(404);
    expect(await response.text()).not.toContain("<svg");
  });

  it("sirve un PNG 720x720 con marca de agua sin rutas vectoriales", async () => {
    const cross = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#FFFFFF"/><rect x="482" y="150" width="60" height="724" fill="#000000"/><rect x="150" y="482" width="724" height="60" fill="#000000"/></svg>`;
    const png = await sharp(Buffer.from(cross)).png().toBuffer();
    const mask = await buildTransparentMask(png);
    await putRender("render-test-123", mask.toString("base64"));

    const response = await getPreview(new Request("http://localhost:3000"), {
      params: Promise.resolve({ renderId: "render-test-123" }),
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/png");
    expect(response.headers.get("Content-Disposition")).toContain(".png");

    const buffer = Buffer.from(await response.arrayBuffer());
    const metadata = await sharp(buffer).metadata();
    expect(metadata.width).toBe(720);
    expect(metadata.height).toBe(720);
    expect(buffer.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(buffer.toString("utf8")).not.toContain("<svg");

    const raw = await sharp(buffer).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const pixel = (x: number, y: number) => {
      const idx = (y * raw.info.width + x) * 3;
      return [raw.data[idx], raw.data[idx + 1], raw.data[idx + 2]];
    };
    expect(pixel(5, 5)).toEqual([246, 242, 234]);

    let forgedInk = 0;
    let bronze = 0;
    for (let idx = 0; idx < raw.data.length; idx += 3) {
      if (raw.data[idx] === 20 && raw.data[idx + 1] === 18 && raw.data[idx + 2] === 16) forgedInk += 1;
      if (raw.data[idx] === 200 && raw.data[idx + 1] === 155 && raw.data[idx + 2] === 99) bronze += 1;
    }
    expect(forgedInk).toBeGreaterThan(10_000);
    expect(bronze).toBe(0);
  });
});
