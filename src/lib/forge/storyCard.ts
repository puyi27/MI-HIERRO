import sharp from "sharp";
import { renderBrandSignature, renderMaskPreview } from "@/lib/forge-engine/raster";

export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1920;

const CARBON = "#0C0B0A";
const SURFACE = "#151311";
const METAL = "#282622";
const BRONZE = "#C89B63";
const IVORY = "#F2E9DA";
const ASH = "#8C7D6B";
const ART_WIDTH = 780;

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): Rgb {
  const clean = hex.replace("#", "");
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  };
}

async function gradientBackground(): Promise<Buffer> {
  const start = hexToRgb(CARBON);
  const end = hexToRgb(SURFACE);
  const data = Buffer.alloc(STORY_WIDTH * STORY_HEIGHT * 3);
  for (let y = 0; y < STORY_HEIGHT; y += 1) {
    const ratio = y / (STORY_HEIGHT - 1);
    const r = Math.round(start.r + (end.r - start.r) * ratio);
    const g = Math.round(start.g + (end.g - start.g) * ratio);
    const b = Math.round(start.b + (end.b - start.b) * ratio);
    const rowOffset = y * STORY_WIDTH * 3;
    for (let x = 0; x < STORY_WIDTH; x += 1) {
      const offset = rowOffset + x * 3;
      data[offset] = r;
      data[offset + 1] = g;
      data[offset + 2] = b;
    }
  }
  return sharp(data, { raw: { width: STORY_WIDTH, height: STORY_HEIGHT, channels: 3 } }).png().toBuffer();
}

async function rule(width: number, height: number, hex: string): Promise<Buffer> {
  const { r, g, b } = hexToRgb(hex);
  return sharp({
    create: { width, height, channels: 4, background: { r, g, b, alpha: 1 } },
  })
    .png()
    .toBuffer();
}

async function layerWidth(buffer: Buffer): Promise<number> {
  const metadata = await sharp(buffer).metadata();
  return metadata.width ?? 0;
}

async function layerHeight(buffer: Buffer): Promise<number> {
  const metadata = await sharp(buffer).metadata();
  return metadata.height ?? 0;
}

async function centered(buffer: Buffer, top: number): Promise<{ input: Buffer; top: number; left: number }> {
  const width = await layerWidth(buffer);
  return { input: buffer, top, left: Math.max(0, Math.round((STORY_WIDTH - width) / 2)) };
}

export async function renderStoryCard(maskPng: Buffer): Promise<Buffer> {
  const background = await gradientBackground();
  const art = await renderMaskPreview(maskPng, { width: ART_WIDTH, format: "png", backdrop: "hierro" });
  const signature = await renderBrandSignature("MI HIERRO", { width: 470, ink: BRONZE });
  const domain = await renderBrandSignature("mihierro.es", { width: 320, ink: IVORY });
  const legal = await renderBrandSignature("DISEÑO GRÁFICO / NO ES IDENTIFICACIÓN OFICIAL", { width: 620, ink: ASH });
  const topRule = await rule(720, 2, METAL);
  const bottomRule = await rule(720, 2, METAL);
  const artHeight = await layerHeight(art);

  const composites = await Promise.all([
    centered(signature, 150),
    centered(topRule, 250),
    centered(art, Math.round((STORY_HEIGHT - artHeight) / 2)),
    centered(bottomRule, 1400),
    centered(domain, 1440),
    centered(legal, 1530),
  ]);

  return sharp(background)
    .composite(composites)
    .resize({ width: STORY_WIDTH, height: STORY_HEIGHT, fit: "cover" })
    .png({ compressionLevel: 9 })
    .toBuffer();
}
