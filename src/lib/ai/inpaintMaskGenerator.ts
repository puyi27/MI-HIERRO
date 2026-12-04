import sharp from "sharp";

export const INPAINT_MASK_SIZE = 1024;
export const INPAINT_PROTECTED_START = 0.28;
export const INPAINT_PROTECTED_END = 0.72;

export type InpaintBand = "TOP" | "BOTTOM";
export type InpaintActionV3 = "ADD_CROWN" | "ADD_CROSS" | "REMOVE_FINIAL";

export function inpaintBandForAction(action: InpaintActionV3, finial: string): InpaintBand {
  if (action === "REMOVE_FINIAL" && (finial === "ESPUELA" || finial === "ANCLA")) return "BOTTOM";
  return "TOP";
}

async function masterSize(masterPng: Buffer): Promise<number> {
  const metadata = await sharp(masterPng).metadata();
  const width = metadata.width ?? 0;
  const height = metadata.height ?? 0;
  if (width === height && width >= 256 && width <= 4096) return width;
  return INPAINT_MASK_SIZE;
}

export async function buildInpaintMask(masterPng: Buffer, band: InpaintBand, sizeOverride?: number): Promise<Buffer> {
  const size = sizeOverride ?? (await masterSize(masterPng));
  const protectedStart = Math.floor(size * INPAINT_PROTECTED_START);
  const protectedEnd = Math.ceil(size * INPAINT_PROTECTED_END);
  const top = band === "TOP" ? 0 : protectedEnd;
  const height = band === "TOP" ? protectedStart : size - protectedEnd;

  const repaintable = await sharp({
    create: { width: size, height, channels: 3, background: { r: 255, g: 255, b: 255 } },
  })
    .png()
    .toBuffer();

  return sharp({
    create: { width: size, height: size, channels: 3, background: { r: 0, g: 0, b: 0 } },
  })
    .composite([{ input: repaintable, top, left: 0 }])
    .greyscale()
    .toColourspace("b-w")
    .png({ compressionLevel: 9 })
    .toBuffer();
}

export async function buildInpaintMaskForAction(masterPng: Buffer, action: InpaintActionV3, finial: string): Promise<Buffer> {
  return buildInpaintMask(masterPng, inpaintBandForAction(action, finial));
}

export async function maskedBandCoverage(maskPng: Buffer): Promise<{ total: number; repaintable: number; size: number }> {
  const { data, info } = await sharp(maskPng).greyscale().raw().toBuffer({ resolveWithObject: true });
  let repaintable = 0;
  for (const value of data) {
    if (value === 255) repaintable += 1;
  }
  return { total: data.length, repaintable, size: info.width };
}
