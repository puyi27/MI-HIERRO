import sharp from "sharp";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

delete process.env.RECRAFT_API_KEY;
process.env.RECRAFT_API_BASE_URL = "https://recraft.test/v1";

const { IndustrialPipelineError, buildIndustrialDelivery, prepareMasterRaster, sanitizeIndustrialSvg } = await import(
  "@/lib/vector/industrialPipeline"
);

const RECRAFT_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500"><path d="M0 0H500V500H0Z" fill="#ffffff"/><path d="M100.456 100.789H400.123V180.456H100.456Z" fill="#111111"/><path d="M220 180H280V420H220"/></svg>';

let master: Buffer;
let blank: Buffer;

beforeEach(async () => {
  vi.unstubAllGlobals();
  delete process.env.RECRAFT_API_KEY;
  if (!master) {
    master = await sharp(
      Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><rect width="800" height="800" fill="#FFFFFF"/><path d="M120 96H392V176H300V416H212V176H120Z" fill="#000000"/></svg>',
      ),
    )
      .png()
      .toBuffer();
    blank = await sharp({ create: { width: 64, height: 64, channels: 3, background: "#FFFFFF" } })
      .png()
      .toBuffer();
  }
});

afterAll(() => {
  vi.unstubAllGlobals();
  delete process.env.RECRAFT_API_KEY;
});

describe("pipeline vectorial industrial", () => {
  it("preacondiciona el maestro en 1024x1024 con margen blanco", async () => {
    const prepared = await prepareMasterRaster(master);
    const metadata = await sharp(prepared).metadata();
    expect(metadata.width).toBe(1024);
    expect(metadata.height).toBe(1024);
    const stats = await sharp(prepared).stats();
    expect(stats.channels[0].min).toBe(0);
    expect(stats.channels[0].max).toBe(255);
  });

  it("prioriza Recraft Vectorizer Pro y sanea el SVG sin fondo blanco", async () => {
    process.env.RECRAFT_API_KEY = "test-key";
    const bodies: Array<Record<string, unknown>> = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      expect(String(input)).toBe("https://recraft.test/v1/images/vectorize");
      bodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
      return new Response(
        JSON.stringify({ image: { b64_json: Buffer.from(RECRAFT_SVG).toString("base64") } }),
        { status: 200 },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const delivery = await buildIndustrialDelivery(master, {
      forgeabilityIndex: 88,
      initials: "JG",
      style: "heraldico",
    });

    expect(delivery.source).toBe("recraft");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(bodies[0].version).toBe("v1_pro");
    expect(bodies[0].shape_stacking).toBe("cut_out");
    expect(bodies[0].negative_prompt).toBeUndefined();
    expect(bodies[0].style).toBeUndefined();
    expect(bodies[0].text_layout).toBeUndefined();
    expect(bodies[0].artistic_level).toBeUndefined();

    expect(delivery.blackSvg.startsWith("<svg")).toBe(true);
    expect(delivery.blackSvg).toContain('viewBox="0 0 1000 1000"');
    expect(delivery.blackSvg).toContain('fill="#000000"');
    expect(delivery.blackSvg).not.toMatch(/#fff(?:fff)?/i);
    expect(delivery.blackSvg.match(/<path/g)).toHaveLength(2);
    expect(delivery.blackSvg).not.toMatch(/\d\.\d{3,}/);

    const pathData = [...delivery.blackSvg.matchAll(/ d="([^"]+)"/g)].map((match) => match[1]);
    expect(pathData).toHaveLength(2);
    for (const data of pathData) expect(data.trim()).toMatch(/Z$/);

    expect(delivery.ivorySvg).toContain('fill="#F2E9DA"');
    expect(delivery.ivorySvg).not.toContain('fill="#000000"');

    const png = await sharp(delivery.png4096).metadata();
    expect(png.width).toBe(4096);
    expect(png.height).toBe(4096);
    expect(png.density).toBe(300);
    expect(png.hasAlpha).toBe(true);

    expect(delivery.pdf.subarray(0, 5).toString("utf8")).toBe("%PDF-");
    expect(delivery.dxf).toContain("LWPOLYLINE");
    expect(delivery.dxf).toMatch(/INSUNITS\n70\n4/);
  });

  it("activa el fallback @neplex/vectorizer sin RECRAFT_API_KEY ni red", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const delivery = await buildIndustrialDelivery(master);

    expect(delivery.source).toBe("neplex");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(delivery.blackSvg).toContain('viewBox="0 0 1000 1000"');
    expect(delivery.blackSvg).toMatch(/<path/);
    expect(delivery.ivorySvg).toContain("#F2E9DA");
  });

  it("cae al fallback cuando Recraft devuelve error", async () => {
    process.env.RECRAFT_API_KEY = "test-key";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("upstream", { status: 503 })),
    );

    const delivery = await buildIndustrialDelivery(master);
    expect(delivery.source).toBe("neplex");
  });

  it("cae al fallback cuando Recraft devuelve un SVG sin contornos", async () => {
    process.env.RECRAFT_API_KEY = "test-key";
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ image: { b64_json: Buffer.from("<svg></svg>").toString("base64") } }), {
            status: 200,
          }),
      ),
    );

    const delivery = await buildIndustrialDelivery(master);
    expect(delivery.source).toBe("neplex");
  });

  it("rechaza maestros sin tinta", async () => {
    await expect(prepareMasterRaster(blank)).rejects.toBeInstanceOf(IndustrialPipelineError);
    await expect(buildIndustrialDelivery(blank)).rejects.toBeInstanceOf(IndustrialPipelineError);
  });

  it("sanea rutas sin cerrar, redondea a 2 decimales y elimina blancos", () => {
    const svg = sanitizeIndustrialSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"><rect width="200" height="100" fill="#FFFFFF"/><path d="M10.12345 10.98765H90.55555V90.44444H10.12345" fill="#fff"/><path d="M20 20H180V80H20" fill="#000000" transform="translate(10.12345 5.98765)"/></svg>',
    );
    expect(svg).toContain('viewBox="0 0 1000 1000"');
    expect(svg).not.toMatch(/#fff(?:fff)?/i);
    expect(svg.match(/<path/g)).toHaveLength(1);
    expect(svg).not.toMatch(/\d\.\d{3,}/);
    expect(svg).toMatch(/Z"/);
  });
});
