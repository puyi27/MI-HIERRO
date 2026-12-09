import sharp from "sharp";
import { beforeEach, describe, expect, it } from "vitest";
import { buildTransparentMask } from "@/lib/ai/recraft";
import { putRender, resetMemoryJobStore } from "@/lib/forge/jobStore";
import { STORY_HEIGHT, STORY_WIDTH, renderStoryCard } from "@/lib/forge/storyCard";

delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;
delete process.env.DATABASE_URL;

const { GET: getStory } = await import("@/app/api/forge/story/[renderId]/route");

const CROSS = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#FFFFFF"/><rect x="482" y="150" width="60" height="724" fill="#000000"/><rect x="150" y="482" width="724" height="60" fill="#000000"/></svg>`;

async function mask(): Promise<Buffer> {
  const png = await sharp(Buffer.from(CROSS)).png().toBuffer();
  return buildTransparentMask(png);
}

beforeEach(() => {
  resetMemoryJobStore();
});

describe("tarjeta Story 9:16", () => {
  it("compone un PNG 1080x1920 sin markup vectorial", async () => {
    const png = await renderStoryCard(await mask());
    const metadata = await sharp(png).metadata();
    expect(metadata.width).toBe(1080);
    expect(metadata.height).toBe(1920);
    expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(png.toString("utf8")).not.toContain("<svg");
    expect(png.toString("utf8")).not.toContain("<path");
    expect(png.toString("utf8")).not.toContain("image/svg+xml");
    expect(STORY_WIDTH).toBe(1080);
    expect(STORY_HEIGHT).toBe(1920);
  });

  it("sirve la tarjeta con marca de agua desde la ruta raster", async () => {
    const renderId = "story-render-0001";
    await putRender(renderId, (await mask()).toString("base64"));

    const response = await getStory(new Request("http://localhost:3000"), {
      params: Promise.resolve({ renderId }),
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/png");
    expect(response.headers.get("Content-Disposition")).toContain(".png");

    const buffer = Buffer.from(await response.arrayBuffer());
    const metadata = await sharp(buffer).metadata();
    expect(metadata.width).toBe(1080);
    expect(metadata.height).toBe(1920);
    expect(buffer.toString("utf8")).not.toContain("<svg");
  });

  it("devuelve 404 sin lámina y 400 con identificador inválido", async () => {
    const missing = await getStory(new Request("http://localhost:3000"), {
      params: Promise.resolve({ renderId: "missing-story-0001" }),
    });
    expect(missing.status).toBe(404);
    expect(await missing.text()).not.toContain("<svg");

    const invalid = await getStory(new Request("http://localhost:3000"), {
      params: Promise.resolve({ renderId: "abc" }),
    });
    expect(invalid.status).toBe(400);
  });

  it("compone la Story 9:16 en servidor para burladero, polo, forja, brasa, capote, cuero, sello y cancela sin SVG", async () => {
    const renderId = "story-material-0001";
    await putRender(renderId, (await mask()).toString("base64"));

    const queries = [
      "?material=burladero&paint=BLANCO_CAL",
      "?material=burladero&paint=ORO_ALBERO",
      "?material=forja",
      "?material=brasa",
      "?material=polo&polo=VERDE_BOTELLA&thread=ORO",
      "?material=polo&polo=MARINO&thread=ROSA_CAPOTE",
      "?material=polo&polo=ROSA_CAPOTE&thread=PLATA",
      "?material=capote&ink=NEGRA",
      "?material=cuero",
      "?material=sello&metal=plata",
      "?material=cancela",
    ];
    await Promise.all(
      queries.map(async (query) => {
        const response = await getStory(new Request(`http://localhost:3000/api/forge/story/${renderId}${query}`), {
          params: Promise.resolve({ renderId }),
        });
        expect(response.status).toBe(200);
        expect(response.headers.get("Content-Type")).toBe("image/png");
        const buf = Buffer.from(await response.arrayBuffer());
        const meta = await sharp(buf).metadata();
        expect(meta.width).toBe(1080);
        expect(meta.height).toBe(1920);
        expect(buf.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
        expect(buf.toString("utf8")).not.toContain("<svg");
      }),
    );
  }, 60_000);
});
