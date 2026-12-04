import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  INPAINT_PROTECTED_END,
  INPAINT_PROTECTED_START,
  buildInpaintMask,
  buildInpaintMaskForAction,
  inpaintBandForAction,
  maskedBandCoverage,
} from "@/lib/ai/inpaintMaskGenerator";

async function masterPng(size = 1024): Promise<Buffer> {
  const markup = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" fill="#FFFFFF"/><rect x="${Math.round(size * 0.45)}" y="${Math.round(size * 0.2)}" width="${Math.round(size * 0.1)}" height="${Math.round(size * 0.6)}" fill="#000000"/></svg>`;
  return sharp(Buffer.from(markup)).png().toBuffer();
}

async function rawMask(maskPng: Buffer) {
  return sharp(maskPng).greyscale().raw().toBuffer({ resolveWithObject: true });
}

describe("máscara binaria de inpaint", () => {
  it("genera una máscara TOP del tamaño exacto del maestro con solo 0 y 255", async () => {
    const mask = await buildInpaintMask(await masterPng(), "TOP");
    const { data, info } = await rawMask(mask);
    expect(info.width).toBe(1024);
    expect(info.height).toBe(1024);
    expect(info.channels).toBe(1);

    const values = new Set<number>(Array.from(data));
    expect(Array.from(values).sort((left, right) => left - right)).toEqual([0, 255]);

    const start = Math.floor(1024 * INPAINT_PROTECTED_START);
    const end = Math.ceil(1024 * INPAINT_PROTECTED_END);
    for (let y = 0; y < start; y += 1) {
      expect(data[y * 1024 + 512]).toBe(255);
    }
    for (let y = start; y < end; y += 1) {
      for (let x = 0; x < 1024; x += 1) {
        expect(data[y * 1024 + x]).toBe(0);
      }
    }
    for (let y = end; y < 1024; y += 1) {
      expect(data[y * 1024 + 512]).toBe(0);
    }
  });

  it("genera una máscara BOTTOM sin tocar el bloque central de iniciales", async () => {
    const mask = await buildInpaintMask(await masterPng(), "BOTTOM");
    const { data } = await rawMask(mask);
    const start = Math.floor(1024 * INPAINT_PROTECTED_START);
    const end = Math.ceil(1024 * INPAINT_PROTECTED_END);

    for (let y = 0; y < start; y += 1) {
      expect(data[y * 1024 + 512]).toBe(0);
    }
    for (let y = start; y < end; y += 1) {
      for (let x = 0; x < 1024; x += 1) {
        expect(data[y * 1024 + x]).toBe(0);
      }
    }
    for (let y = end; y < 1024; y += 1) {
      expect(data[y * 1024 + 512]).toBe(255);
    }
  });

  it("respeta el tamaño de un maestro cuadrado distinto de 1024", async () => {
    const mask = await buildInpaintMaskForAction(await masterPng(768), "ADD_CROWN", "NONE");
    const metadata = await sharp(mask).metadata();
    expect(metadata.width).toBe(768);
    expect(metadata.height).toBe(768);
    const coverage = await maskedBandCoverage(mask);
    expect(coverage.size).toBe(768);
    expect(coverage.repaintable).toBeGreaterThan(0);
    expect(coverage.repaintable).toBeLessThan(coverage.total);
  });

  it("mapea cada acción a la franja correcta según el remate vigente", () => {
    expect(inpaintBandForAction("ADD_CROWN", "NONE")).toBe("TOP");
    expect(inpaintBandForAction("ADD_CROSS", "CORONA")).toBe("TOP");
    expect(inpaintBandForAction("REMOVE_FINIAL", "CORONA")).toBe("TOP");
    expect(inpaintBandForAction("REMOVE_FINIAL", "CRUZ")).toBe("TOP");
    expect(inpaintBandForAction("REMOVE_FINIAL", "ESPUELA")).toBe("BOTTOM");
    expect(inpaintBandForAction("REMOVE_FINIAL", "ANCLA")).toBe("BOTTOM");
  });
});
