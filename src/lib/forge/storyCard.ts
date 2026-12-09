import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { renderBrandSignature, renderMaskPreview } from "@/lib/forge-engine/raster";
import {
  BURLADERO_PAINTS,
  CAPOTE_INKS,
  CAPOTE_THREADS,
  MATERIAL_SCENES,
  POLO_COLORS,
  smoothstep,
  type ParsedStoryMaterialQuery,
} from "@/lib/forge/materialScenes";

export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1920;

const CARBON = "#0C0B0A";
const SURFACE = "#151311";
const METAL = "#282622";
const BRONZE = "#C89B63";
const IVORY = "#F2E9DA";
const ASH = "#8C7D6B";
const ART_WIDTH = 780;
const MOCKUP_TILE_SIZE = 860;

interface Rgb {
  r: number;
  g: number;
  b: number;
}

interface IronPbrField {
  size: number;
  height: Float32Array;
  nx: Float32Array;
  ny: Float32Array;
  nz: Float32Array;
  edge: Float32Array;
  shadow: Float32Array;
}

function hexToRgb(hex: string): Rgb {
  const clean = hex.replace("#", "");
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  };
}

function clampByte(value: number): number {
  return value <= 0 ? 0 : value >= 255 ? 255 : Math.round(value);
}

function separableBlur(src: Float32Array, size: number, radius: number): Float32Array {
  const tmp = new Float32Array(size * size);
  const dst = new Float32Array(size * size);
  const win = radius * 2 + 1;

  for (let y = 0; y < size; y += 1) {
    const row = y * size;
    let acc = 0;
    for (let dx = -radius; dx <= radius; dx += 1) {
      const cx = Math.max(0, Math.min(size - 1, dx));
      acc += src[row + cx];
    }
    for (let x = 0; x < size; x += 1) {
      tmp[row + x] = acc / win;
      const addX = Math.min(size - 1, x + radius + 1);
      const subX = Math.max(0, x - radius);
      acc += src[row + addX] - src[row + subX];
    }
  }

  for (let x = 0; x < size; x += 1) {
    let acc = 0;
    for (let dy = -radius; dy <= radius; dy += 1) {
      const cy = Math.max(0, Math.min(size - 1, dy));
      acc += tmp[cy * size + x];
    }
    for (let y = 0; y < size; y += 1) {
      dst[y * size + x] = acc / win;
      const addY = Math.min(size - 1, y + radius + 1);
      const subY = Math.max(0, y - radius);
      acc += tmp[addY * size + x] - tmp[subY * size + x];
    }
  }

  return dst;
}

function sampleField(arr: Float32Array, size: number, fx: number, fy: number): number {
  const ix = Math.round(fx);
  const iy = Math.round(fy);
  if (ix < 0 || ix >= size || iy < 0 || iy >= size) return 0;
  return arr[iy * size + ix];
}

async function buildMaskPbrField(maskPng: Buffer): Promise<IronPbrField> {
  const size = MOCKUP_TILE_SIZE;
  const decoded = await sharp(maskPng)
    .ensureAlpha()
    .resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .raw()
    .toBuffer();

  const len = size * size;
  const height = new Float32Array(len);
  for (let i = 0; i < len; i += 1) {
    const p = i * 4;
    const alpha = decoded[p + 3];
    if (alpha > 16) {
      height[i] = alpha / 255;
    } else {
      const lum = 0.299 * decoded[p] + 0.587 * decoded[p + 1] + 0.114 * decoded[p + 2];
      height[i] = lum < 96 ? 1 - lum / 96 : 0;
    }
  }

  const bevel1 = separableBlur(height, size, 2);
  const bevel = separableBlur(bevel1, size, 3);
  const shadow = separableBlur(bevel, size, 7);

  const nx = new Float32Array(len);
  const ny = new Float32Array(len);
  const nz = new Float32Array(len);
  const edge = new Float32Array(len);

  for (let y = 1; y < size - 1; y += 1) {
    for (let x = 1; x < size - 1; x += 1) {
      const idx = y * size + x;
      const gx = (bevel[idx + 1] - bevel[idx - 1]) * 3.8;
      const gy = (bevel[idx + size] - bevel[idx - size]) * 3.8;
      const inv = 1 / Math.sqrt(gx * gx + gy * gy + 1);
      nx[idx] = -gx * inv;
      ny[idx] = -gy * inv;
      nz[idx] = inv;
      edge[idx] = Math.min(1, Math.sqrt(gx * gx + gy * gy) * 0.92);
    }
  }

  return { size, height, nx, ny, nz, edge, shadow };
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

async function loadStudioTileRaw(options: ParsedStoryMaterialQuery): Promise<Buffer> {
  const scene = MATERIAL_SCENES[options.mode];
  const fallbackRgb = hexToRgb(scene.storyTintHex);
  const relPath = scene.imagePath?.replace(/^\//, "");
  if (relPath) {
    const absPath = path.resolve(process.cwd(), "public", relPath);
    try {
      const file = await fs.readFile(absPath);
      return await sharp(file)
        .resize(MOCKUP_TILE_SIZE, MOCKUP_TILE_SIZE, { fit: "cover" })
        .ensureAlpha()
        .raw()
        .toBuffer();
    } catch {
      return sharp({
        create: {
          width: MOCKUP_TILE_SIZE,
          height: MOCKUP_TILE_SIZE,
          channels: 4,
          background: { r: fallbackRgb.r, g: fallbackRgb.g, b: fallbackRgb.b, alpha: 1 },
        },
      })
        .raw()
        .toBuffer();
    }
  }
  return sharp({
    create: {
      width: MOCKUP_TILE_SIZE,
      height: MOCKUP_TILE_SIZE,
      channels: 4,
      background: { r: fallbackRgb.r, g: fallbackRgb.g, b: fallbackRgb.b, alpha: 1 },
    },
  })
    .raw()
    .toBuffer();
}

async function composeMaterialTile(maskPng: Buffer, options: ParsedStoryMaterialQuery): Promise<Buffer> {
  const size = MOCKUP_TILE_SIZE;
  const scene = MATERIAL_SCENES[options.mode];
  const [tileData, field] = await Promise.all([loadStudioTileRaw(options), buildMaskPbrField(maskPng)]);

  const len = size * size;
  const tileLuma = new Float32Array(len);
  let lumaSum = 0;
  for (let i = 0; i < len; i += 1) {
    const p = i * 4;
    const lum = 0.299 * tileData[p] + 0.587 * tileData[p + 1] + 0.114 * tileData[p + 2];
    tileLuma[i] = lum;
    lumaSum += lum;
  }
  const meanLuma = lumaSum / len;
  const smoothedLuma = separableBlur(tileLuma, size, 3);
  const foldDx = new Float32Array(len);
  const foldDy = new Float32Array(len);
  for (let y = 1; y < size - 1; y += 1) {
    for (let x = 1; x < size - 1; x += 1) {
      const idx = y * size + x;
      foldDx[idx] = ((smoothedLuma[idx + 1] - smoothedLuma[idx - 1]) / 255) * 26;
      foldDy[idx] = ((smoothedLuma[idx + size] - smoothedLuma[idx - size]) / 255) * 26;
    }
  }

  const lxRaw = -0.22;
  const lyRaw = -0.26;
  const lzRaw = 0.68;
  const lLen = Math.hypot(lxRaw, lyRaw, lzRaw) || 1;
  const lx = lxRaw / lLen;
  const ly = lyRaw / lLen;
  const lz = lzRaw / lLen;
  const hx = lx;
  const hy = ly;
  const hz = lz + 1;
  const hLen = Math.hypot(hx, hy, hz) || 1;
  const hnx = hx / hLen;
  const hny = hy / hLen;
  const hnz = hz / hLen;

  const proj = scene.projection;
  const boxW = size * proj.widthRatio;
  const boxH = size * proj.heightRatio;
  const boxLeft = size * proj.centerX - boxW / 2;
  const boxTop = size * proj.centerY - boxH / 2;
  const ovalRx = boxW * 0.54;
  const ovalRy = boxH * 0.54;
  const ovalCx = size * proj.centerX;
  const ovalCy = size * proj.centerY;

  const burladeroSpec = BURLADERO_PAINTS[options.burladeroPaint];
  const poloSpec = POLO_COLORS[options.poloColor];
  const poloThreadSpec = CAPOTE_THREADS[options.poloThread];
  const capoteInkSpec = CAPOTE_INKS[options.capoteInk];
  const shadowOffX = scene.lighting.shadowOffsetX;
  const shadowOffY = scene.lighting.shadowOffsetY;

  const out = Buffer.alloc(tileData.length);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = y * size + x;
      const p = idx * 4;
      let br = tileData[p];
      let bg = tileData[p + 1];
      let bb = tileData[p + 2];

      if (options.mode === "polo" && options.poloColor !== "BLANCO") {
        const lum = tileLuma[idx];
        const chroma = Math.max(br, bg, bb) - Math.min(br, bg, bb);
        const fabricMask = (1 - smoothstep(14, 28, chroma)) * smoothstep(110, 152, lum);
        const xr = x / size;
        const yr = y / size;
        const distTopBtn = Math.hypot(xr - 0.498, yr - 0.335);
        const distBotBtn = Math.hypot(xr - 0.498, yr - 0.455);
        const btnMask = Math.max(1 - smoothstep(0.014, 0.024, distTopBtn), 1 - smoothstep(0.014, 0.024, distBotBtn));
        const dyeWeight = fabricMask * (1 - btnMask);
        if (dyeWeight > 0.01) {
          const ratio = Math.max(0.28, Math.min(1.16, lum / 228));
          const tr = poloSpec.rgb[0] * ratio;
          const tg = poloSpec.rgb[1] * ratio;
          const tb = poloSpec.rgb[2] * ratio;
          br = br * (1 - dyeWeight) + tr * dyeWeight;
          bg = bg * (1 - dyeWeight) + tg * dyeWeight;
          bb = bb * (1 - dyeWeight) + tb * dyeWeight;
        }
      } else if (options.mode === "sello" && options.selloMetal === "oro") {
        const lum = tileLuma[idx];
        if (lum > 38) {
          const factor = Math.min(1, (lum - 38) / 85);
          br = br * (1 - factor) + lum * 1.12 * factor;
          bg = bg * (1 - factor) + lum * 0.89 * factor;
          bb = bb * (1 - factor) + lum * 0.44 * factor;
        }
      }

      const distLight = Math.hypot(x / size - 0.34, y / size - 0.32);
      const spotlight = 1 + Math.max(0, 1 - distLight * 1.55) * 0.2;
      br *= spotlight;
      bg *= spotlight;
      bb *= spotlight;

      const insideOval =
        proj.shape !== "oval" ||
        ((x - ovalCx) / ovalRx) * ((x - ovalCx) / ovalRx) + ((y - ovalCy) / ovalRy) * ((y - ovalCy) / ovalRy) <= 1;

      const u = ((x - boxLeft) / boxW) * size;
      const v = ((y - boxTop) / boxH) * size;
      const su = u + foldDx[idx] * scene.lighting.displacementScale * 0.14;
      const sv = v + foldDy[idx] * scene.lighting.displacementScale * 0.14;

      const shadowSample = insideOval
        ? sampleField(field.shadow, size, su - shadowOffX * (size / boxW), sv - shadowOffY * (size / boxH))
        : 0;

      if (shadowSample > 0.01 && options.mode !== "cuero") {
        const shadowDarken = shadowSample * scene.lighting.shadowOpacity;
        if (options.brasa) {
          br = br * (1 - shadowDarken * 0.72) + shadowSample * 95 * 0.65;
          bg = bg * (1 - shadowDarken * 0.85) + shadowSample * 24 * 0.45;
          bb = bb * (1 - shadowDarken * 0.92);
        } else if (options.mode === "cancela") {
          br *= 1 - shadowDarken * 0.58;
          bg *= 1 - shadowDarken * 0.62;
          bb *= 1 - shadowDarken * 0.68;
        } else {
          br *= 1 - shadowDarken * 0.76;
          bg *= 1 - shadowDarken * 0.76;
          bb *= 1 - shadowDarken * 0.76;
        }
      }

      const w = insideOval ? sampleField(field.height, size, su, sv) : 0;
      const edge = insideOval ? sampleField(field.edge, size, su, sv) : 0;

      if (options.mode === "cuero" && shadowSample > 0.02 && w < 0.95) {
        const toastHalo = Math.max(0, shadowSample - w * 0.9) * 0.55;
        br *= 1 - toastHalo * 0.34;
        bg *= 1 - toastHalo * 0.48;
        bb *= 1 - toastHalo * 0.62;
      }

      if (w > 0.02) {
        let nxv = sampleField(field.nx, size, su, sv);
        let nyv = sampleField(field.ny, size, su, sv);
        let nzv = sampleField(field.nz, size, su, sv) || 1;
        let stitchWave = 0;

        if (options.mode === "cuero") {
          nxv = -nxv * 0.85;
          nyv = -nyv * 0.85;
        } else if (options.mode === "polo") {
          const gLen = Math.hypot(nxv, nyv);
          const tx = gLen > 0.05 ? -nyv / gLen : 0.707;
          const ty = gLen > 0.05 ? nxv / gLen : 0.707;
          stitchWave = Math.sin((x * tx + y * ty) * 1.45);
          nxv += stitchWave * 0.28 * tx;
          nyv += stitchWave * 0.28 * ty;
          const nrm = Math.hypot(nxv, nyv, nzv) || 1;
          nxv /= nrm;
          nyv /= nrm;
          nzv /= nrm;
        }

        const ndotl = Math.max(0, nxv * lx + nyv * ly + nzv * lz);
        const ndoth = Math.max(0, nxv * hnx + nyv * hny + nzv * hnz);
        const spec = Math.pow(ndoth, scene.lighting.shininess) * scene.lighting.specular;
        const diff = scene.lighting.ambient + scene.lighting.diffuse * ndotl;

        let mr = 0;
        let mg = 0;
        let mb = 0;

        if (options.mode === "forja") {
          const grain = (tileLuma[idx] - meanLuma) * 0.44;
          const steelBase = (options.brasa ? 88 : 108) + grain;
          const edgeRim = edge * (38 + ndoth * 128);
          mr = steelBase * diff + spec * 245 + edgeRim;
          mg = (steelBase + 3) * diff + spec * 248 + edgeRim * 0.98;
          mb = (steelBase + 9) * diff + spec * 255 + edgeRim;
          if (options.brasa) {
            const heat = Math.min(1, edge * 1.38 + 0.14);
            mr = mr * (1 - heat * 0.72) + 255 * heat * 0.96;
            mg = mg * (1 - heat * 0.78) + (112 + edge * 92) * heat * 0.84;
            mb = mb * (1 - heat * 0.92) + 18 * heat * 0.3;
          }
        } else if (options.mode === "burladero") {
          const woodGrain = (tileLuma[idx] - meanLuma) * 0.24;
          const sunTone = 0.88 + ndotl * 0.14;
          mr = burladeroSpec.rgb[0] * sunTone + woodGrain * 0.4;
          mg = burladeroSpec.rgb[1] * sunTone + woodGrain * 0.4;
          mb = burladeroSpec.rgb[2] * sunTone + woodGrain * 0.4;
        } else if (options.mode === "capote") {
          const canvasGrain = (tileLuma[idx] - meanLuma) * 0.26;
          const weaveLum = Math.max(0.74, Math.min(1.06, tileLuma[idx] / 210));
          mr = (capoteInkSpec.rgb[0] + canvasGrain * 0.35) * weaveLum;
          mg = (capoteInkSpec.rgb[1] + canvasGrain * 0.35) * weaveLum;
          mb = (capoteInkSpec.rgb[2] + canvasGrain * 0.35) * weaveLum;
        } else if (options.mode === "polo") {
          const cordContrast = 0.88 + stitchWave * 0.14;
          const microWeave = (tileLuma[idx] - meanLuma) * 0.06;
          const edgeShade = 1 - edge * 0.16;
          mr = (poloThreadSpec.baseRgb[0] * diff * cordContrast + poloThreadSpec.highlightRgb[0] * spec * 0.62) * edgeShade + microWeave;
          mg = (poloThreadSpec.baseRgb[1] * diff * cordContrast + poloThreadSpec.highlightRgb[1] * spec * 0.62) * edgeShade + microWeave;
          mb = (poloThreadSpec.baseRgb[2] * diff * cordContrast + poloThreadSpec.highlightRgb[2] * spec * 0.62) * edgeShade + microWeave;
        } else if (options.mode === "cuero") {
          const innerRim = Math.max(0, (nxv * lx + nyv * ly) * 0.65);
          mr = br * 0.44 * (0.68 + ndotl * 0.35 + innerRim * 0.25);
          mg = bg * 0.34 * (0.64 + ndotl * 0.32 + innerRim * 0.2);
          mb = bb * 0.26 * (0.6 + ndotl * 0.28 + innerRim * 0.15);
        } else if (options.mode === "sello") {
          if (options.selloMetal === "oro") {
            mr = 132 * diff + spec * 245;
            mg = 98 * diff + spec * 208;
            mb = 42 * diff + spec * 120;
          } else {
            mr = 115 * diff + spec * 230;
            mg = 118 * diff + spec * 234;
            mb = 124 * diff + spec * 242;
          }
        } else {
          mr = 23 * diff + spec * 68;
          mg = 21 * diff + spec * 64;
          mb = 20 * diff + spec * 60;
        }

        br = br * (1 - w) + mr * w;
        bg = bg * (1 - w) + mg * w;
        bb = bb * (1 - w) + mb * w;
      }

      out[p] = clampByte(br);
      out[p + 1] = clampByte(bg);
      out[p + 2] = clampByte(bb);
      out[p + 3] = 255;
    }
  }

  const baseBuffer = await sharp(out, { raw: { width: size, height: size, channels: 4 } }).png().toBuffer();

  const isLightTile =
    options.mode === "cancela" ||
    options.mode === "capote" ||
    (options.mode === "polo" && options.poloColor === "BLANCO");
  const watermarkColor = isLightTile ? "#4E473F" : "#F2E9DA";
  const stamp = await renderBrandSignature("MI HIERRO · VISTA ORIENTATIVA", { width: 410, ink: watermarkColor });
  const domainStamp = await renderBrandSignature("mihierro.es", { width: 170, ink: watermarkColor });
  const stampHeight = await layerHeight(stamp);
  const stampWidth = await layerWidth(stamp);
  const domainHeight = await layerHeight(domainStamp);
  const domainWidth = await layerWidth(domainStamp);

  return sharp(baseBuffer)
    .composite([
      {
        input: stamp,
        top: Math.max(0, size - stampHeight - 28),
        left: Math.max(0, Math.min(size - stampWidth, 28)),
      },
      {
        input: domainStamp,
        top: Math.max(0, size - domainHeight - 28),
        left: Math.max(0, size - domainWidth - 28),
      },
    ])
    .png()
    .toBuffer();
}

function storySubtitle(options: ParsedStoryMaterialQuery): string {
  if (options.mode === "forja") {
    return options.brasa ? "ACERO AL ROJO VIVO" : "ACERO FORJADO EN YUNQUE";
  }
  if (options.mode === "burladero") {
    return `BURLADERO DE FINCA · ${BURLADERO_PAINTS[options.burladeroPaint].label.toUpperCase()}`;
  }
  if (options.mode === "polo") {
    return `POLO ${POLO_COLORS[options.poloColor].label.toUpperCase()} · HILO ${CAPOTE_THREADS[options.poloThread].label.toUpperCase()}`;
  }
  if (options.mode === "capote") {
    return `CAPOTE DE BREGA · ${CAPOTE_INKS[options.capoteInk].label.toUpperCase()}`;
  }
  if (options.mode === "sello") {
    return options.selloMetal === "oro" ? "ANILLO SELLO · ORO ENVEJECIDO" : "ANILLO SELLO · PLATA OXIDADA";
  }
  return MATERIAL_SCENES[options.mode].label.toUpperCase();
}

export async function renderStoryCard(
  maskPng: Buffer,
  materialOptions?: ParsedStoryMaterialQuery,
): Promise<Buffer> {
  const background = await gradientBackground();
  const signature = await renderBrandSignature("MI HIERRO", { width: 460, ink: BRONZE });
  const domain = await renderBrandSignature("mihierro.es", { width: 280, ink: IVORY });
  const legal = await renderBrandSignature("DISEÑO GRÁFICO / NO ES IDENTIFICACIÓN OFICIAL", { width: 680, ink: ASH });
  const topRule = await rule(720, 2, METAL);
  const bottomRule = await rule(720, 2, METAL);

  const isCustomMaterial = Boolean(materialOptions && materialOptions.mode !== "tecnica");
  const art = isCustomMaterial
    ? await composeMaterialTile(maskPng, materialOptions as ParsedStoryMaterialQuery)
    : await renderMaskPreview(maskPng, { width: ART_WIDTH, format: "png", backdrop: "hierro" });

  const artHeight = await layerHeight(art);

  const composites = await Promise.all([
    centered(signature, 150),
    centered(topRule, 245),
    centered(art, Math.round((STORY_HEIGHT - artHeight) / 2)),
    ...(isCustomMaterial
      ? [centered(await renderBrandSignature(storySubtitle(materialOptions as ParsedStoryMaterialQuery), { width: 520, ink: BRONZE }), 286)]
      : []),
    centered(bottomRule, 1460),
    centered(domain, 1500),
    centered(legal, 1580),
  ]);

  return sharp(background)
    .composite(composites)
    .resize({ width: STORY_WIDTH, height: STORY_HEIGHT, fit: "cover" })
    .png({ compressionLevel: 9 })
    .toBuffer();
}
