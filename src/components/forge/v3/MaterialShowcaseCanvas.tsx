"use client";

import { useEffect, useRef, useState } from "react";
import { ZoomIn, ZoomOut } from "lucide-react";
import {
  ALMOHADILLA_COLORS,
  ALMOHADILLA_THREADS,
  CAPOTE_THREADS,
  MATERIAL_SCENES,
  POLO_COLORS,
  POLO_THREADS,
  SUDADERO_THREADS,
  extractIronWeightFromLuminance,
  smoothstep,
  type MaterialShowcaseConfig,
} from "@/lib/forge/materialScenes";

const RENDER_SIZE = 720;

interface IronField {
  size: number;
  height: Float32Array;
  dist: Float32Array;
  nx: Float32Array;
  ny: Float32Array;
  nz: Float32Array;
  sobelX: Float32Array;
  sobelY: Float32Array;
  edge: Float32Array;
  microOcclusion: Float32Array;
  shadow: Float32Array;
}

interface BackdropPixels {
  data: Uint8ClampedArray;
  luma: Float32Array;
  foldDx: Float32Array;
  foldDy: Float32Array;
  meanLuma: number;
}

const backdropCache = new Map<string, Promise<BackdropPixels | null>>();

function separableBlur(src: Float32Array, size: number, radius: number): Float32Array {
  const temp = new Float32Array(size * size);
  const dst = new Float32Array(size * size);
  const windowSize = radius * 2 + 1;

  for (let y = 0; y < size; y += 1) {
    const row = y * size;
    let acc = src[row] * (radius + 1);
    for (let k = 1; k <= radius; k += 1) acc += src[row + Math.min(size - 1, k)];
    for (let x = 0; x < size; x += 1) {
      temp[row + x] = acc / windowSize;
      const addIdx = Math.min(size - 1, x + radius + 1);
      const subIdx = Math.max(0, x - radius);
      acc += src[row + addIdx] - src[row + subIdx];
    }
  }

  for (let x = 0; x < size; x += 1) {
    let acc = temp[x] * (radius + 1);
    for (let k = 1; k <= radius; k += 1) acc += temp[Math.min(size - 1, k) * size + x];
    for (let y = 0; y < size; y += 1) {
      dst[y * size + x] = acc / windowSize;
      const addRow = Math.min(size - 1, y + radius + 1) * size;
      const subRow = Math.max(0, y - radius) * size;
      acc += temp[addRow + x] - temp[subRow + x];
    }
  }

  return dst;
}

function computeInternalDistance(height: Float32Array, size: number): Float32Array {
  const len = size * size;
  const raw = new Float32Array(len);
  const diag = 1.4142135;

  for (let i = 0; i < len; i += 1) {
    raw[i] = height[i] > 0.35 ? 1000 : 0;
  }

  for (let y = 1; y < size - 1; y += 1) {
    const row = y * size;
    for (let x = 1; x < size - 1; x += 1) {
      const idx = row + x;
      if (raw[idx] === 0) continue;
      let d = raw[idx];
      const left = raw[idx - 1] + 1;
      const top = raw[idx - size] + 1;
      const topLeft = raw[idx - size - 1] + diag;
      const topRight = raw[idx - size + 1] + diag;
      if (left < d) d = left;
      if (top < d) d = top;
      if (topLeft < d) d = topLeft;
      if (topRight < d) d = topRight;
      raw[idx] = d;
    }
  }

  for (let y = size - 2; y >= 1; y -= 1) {
    const row = y * size;
    for (let x = size - 2; x >= 1; x -= 1) {
      const idx = row + x;
      if (raw[idx] === 0) continue;
      let d = raw[idx];
      const right = raw[idx + 1] + 1;
      const bottom = raw[idx + size] + 1;
      const bottomRight = raw[idx + size + 1] + diag;
      const bottomLeft = raw[idx + size - 1] + diag;
      if (right < d) d = right;
      if (bottom < d) d = bottom;
      if (bottomRight < d) d = bottomRight;
      if (bottomLeft < d) d = bottomLeft;
      raw[idx] = d;
    }
  }

  const normalized = new Float32Array(len);
  for (let i = 0; i < len; i += 1) {
    normalized[i] = Math.min(1, raw[i] / 10);
  }
  return separableBlur(normalized, size, 1);
}

function buildIronField(pixels: Uint8ClampedArray, size: number): IronField {
  const len = size * size;
  const height = new Float32Array(len);

  for (let y = 0; y < size; y += 1) {
    const yRatio = y / size;
    for (let x = 0; x < size; x += 1) {
      const idx = y * size + x;
      const p = idx * 4;
      const luma = 0.299 * pixels[p] + 0.587 * pixels[p + 1] + 0.114 * pixels[p + 2];
      height[idx] = extractIronWeightFromLuminance(luma, x / size, yRatio);
    }
  }

  const dist = computeInternalDistance(height, size);
  const microOcclusion = separableBlur(height, size, 2);
  const bevel = separableBlur(microOcclusion, size, 2);
  const shadow = separableBlur(bevel, size, 6);

  const nx = new Float32Array(len);
  const ny = new Float32Array(len);
  const nz = new Float32Array(len);
  const sobelX = new Float32Array(len);
  const sobelY = new Float32Array(len);
  const edge = new Float32Array(len);

  for (let y = 1; y < size - 1; y += 1) {
    const row = y * size;
    for (let x = 1; x < size - 1; x += 1) {
      const idx = row + x;
      const tl = bevel[idx - size - 1];
      const t = bevel[idx - size];
      const tr = bevel[idx - size + 1];
      const l = bevel[idx - 1];
      const r = bevel[idx + 1];
      const bl = bevel[idx + size - 1];
      const b = bevel[idx + size];
      const br = bevel[idx + size + 1];

      const gx = (tr + 2 * r + br - (tl + 2 * l + bl)) * 1.15;
      const gy = (bl + 2 * b + br - (tl + 2 * t + tr)) * 1.15;
      sobelX[idx] = gx;
      sobelY[idx] = gy;
      const inv = 1 / Math.sqrt(gx * gx + gy * gy + 1);
      nx[idx] = -gx * inv;
      ny[idx] = -gy * inv;
      nz[idx] = inv;
      edge[idx] = Math.min(1, Math.sqrt(gx * gx + gy * gy) * 0.9);
    }
  }

  return { size, height, dist, nx, ny, nz, sobelX, sobelY, edge, microOcclusion, shadow };
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function loadBackdropPixels(src: string, fallbackSrc: string | null): Promise<BackdropPixels | null> {
  const key = `${src}|${fallbackSrc ?? ""}`;
  const existing = backdropCache.get(key);
  if (existing) return existing;

  const task = loadImageElement(src)
    .then((img) => {
      if (img || !fallbackSrc) return img;
      return loadImageElement(fallbackSrc);
    })
    .then((img) => {
      if (!img) return null;
      const canvas = document.createElement("canvas");
      canvas.width = RENDER_SIZE;
      canvas.height = RENDER_SIZE;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0, RENDER_SIZE, RENDER_SIZE);
      const data = ctx.getImageData(0, 0, RENDER_SIZE, RENDER_SIZE).data;
      const len = RENDER_SIZE * RENDER_SIZE;
      const luma = new Float32Array(len);
      let sum = 0;
      for (let i = 0; i < len; i += 1) {
        const p = i * 4;
        const lum = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
        luma[i] = lum;
        sum += lum;
      }
      const smoothed = separableBlur(luma, RENDER_SIZE, 3);
      const foldDx = new Float32Array(len);
      const foldDy = new Float32Array(len);
      for (let y = 1; y < RENDER_SIZE - 1; y += 1) {
        for (let x = 1; x < RENDER_SIZE - 1; x += 1) {
          const idx = y * RENDER_SIZE + x;
          foldDx[idx] = ((smoothed[idx + 1] - smoothed[idx - 1]) / 255) * 26;
          foldDy[idx] = ((smoothed[idx + RENDER_SIZE] - smoothed[idx - RENDER_SIZE]) / 255) * 26;
        }
      }
      return { data, luma, foldDx, foldDy, meanLuma: sum / len };
    });

  backdropCache.set(key, task);
  return task;
}

function clampByte(value: number): number {
  return value <= 0 ? 0 : value >= 255 ? 255 : Math.round(value);
}

function sampleField(arr: Float32Array, size: number, fx: number, fy: number): number {
  const ix = Math.round(fx);
  const iy = Math.round(fy);
  if (ix < 0 || ix >= size || iy < 0 || iy >= size) return 0;
  return arr[iy * size + ix];
}

function drawCanvasWatermark(ctx: CanvasRenderingContext2D, size: number, lightBackground: boolean): void {
  ctx.save();
  ctx.font = '600 13px "Cinzel", Georgia, serif';
  ctx.fillStyle = lightBackground ? "rgba(78, 71, 63, 0.22)" : "rgba(242, 233, 218, 0.18)";
  ctx.textBaseline = "middle";
  const stepX = 320;
  const stepY = 128;
  for (let row = -1; row * stepY < size + stepY; row += 1) {
    const y = row * stepY + 80;
    const offset = row % 2 === 0 ? 0 : stepX / 2;
    for (let x = -stepX; x < size + stepX; x += stepX) {
      ctx.save();
      ctx.translate(x + offset, y);
      ctx.rotate((-28 * Math.PI) / 180);
      ctx.fillText("MI HIERRO · VISTA ORIENTATIVA", 0, 0);
      ctx.restore();
    }
  }
  ctx.font = '600 12px "Cinzel", Georgia, serif';
  ctx.fillStyle = lightBackground ? "rgba(22, 20, 18, 0.56)" : "rgba(242, 233, 218, 0.56)";
  ctx.textAlign = "right";
  ctx.fillText("mihierro.es", size - 24, size - 24);
  ctx.restore();
}

function renderSceneToCanvas(
  canvas: HTMLCanvasElement,
  field: IronField,
  backdrop: BackdropPixels | null,
  config: MaterialShowcaseConfig,
  lightPos: { x: number; y: number },
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const size = RENDER_SIZE;
  const scene = MATERIAL_SCENES[config.mode];
  const out = ctx.createImageData(size, size);
  const outData = out.data;

  const lxRaw = lightPos.x - 0.5;
  const lyRaw = lightPos.y - 0.5;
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

  const almohadillaSpec = ALMOHADILLA_COLORS[config.almohadillaColor];
  const almohadillaThreadSpec = ALMOHADILLA_THREADS[config.almohadillaThread];
  const poloSpec = POLO_COLORS[config.poloColor];
  const poloThreadSpec = POLO_THREADS[config.poloThread];
  const capoteThreadSpec = CAPOTE_THREADS[config.capoteThread];
  const sudaderoThreadSpec = SUDADERO_THREADS[config.sudaderoThread];

  const dynShadowX = scene.lighting.shadowOffsetX + (0.5 - lightPos.x) * 6;
  const dynShadowY = scene.lighting.shadowOffsetY + (0.5 - lightPos.y) * 6;

  const isBrasa = scene.renderMode === "forged_steel" && config.forjaState === "brasa";
  const isPoloWhite = config.mode === "polo" && config.poloColor === "BLANCO";
  const lightSurface = isPoloWhite;

  for (let y = 0; y < size; y += 1) {
    const yr = y / size;
    for (let x = 0; x < size; x += 1) {
      const xr = x / size;
      const idx = y * size + x;
      const p = idx * 4;

      let br = 30;
      let bg = 28;
      let bb = 26;
      if (backdrop) {
        br = backdrop.data[p];
        bg = backdrop.data[p + 1];
        bb = backdrop.data[p + 2];
      } else if (config.mode === "almohadilla") {
        const edgeDist = Math.max(Math.abs(xr - 0.5), Math.abs(yr - 0.5));
        const inCushion = edgeDist < 0.43;
        const weave = ((x + y) % 3 === 0 ? 5 : -3) + Math.sin(x * 0.45) * 3;
        if (!inCushion) {
          const table = 28 + Math.sin(y * 0.12) * 4;
          br = table + 6;
          bg = table + 2;
          bb = table - 2;
        } else if (xr >= 0.465 && xr <= 0.535) {
          const band = xr < 0.483 || xr > 0.517;
          const isTag = yr > 0.46 && yr < 0.54;
          if (isTag) {
            br = 68;
            bg = 44;
            bb = 30;
          } else if (band) {
            br = 188 + weave;
            bg = 24;
            bb = 30;
          } else {
            br = 228 + weave;
            bg = 182 + weave;
            bb = 24;
          }
        } else {
          const cushionShade = Math.max(0.74, 1.06 - edgeDist * 0.65);
          const seam = Math.abs(edgeDist - 0.405) < 0.005 ? 0.8 : 1;
          br = almohadillaSpec.rgb[0] * cushionShade * seam + weave;
          bg = almohadillaSpec.rgb[1] * cushionShade * seam + weave;
          bb = almohadillaSpec.rgb[2] * cushionShade * seam + weave;
        }
      }

      if (config.mode === "almohadilla" && backdrop && config.almohadillaColor !== "VERDE") {
        const lum = backdrop.luma[idx];
        const inCenterRibbon = Math.abs(xr - 0.5) < 0.055;
        const greenExcess = bg - Math.max(br, bb);
        const cushionMask =
          yr > 0.19 && !inCenterRibbon && lum < 210 ? smoothstep(2, 14, greenExcess) : 0;
        if (cushionMask > 0.01) {
          const ratio = Math.max(0.32, Math.min(1.18, lum / 118));
          br = br * (1 - cushionMask) + almohadillaSpec.rgb[0] * ratio * cushionMask;
          bg = bg * (1 - cushionMask) + almohadillaSpec.rgb[1] * ratio * cushionMask;
          bb = bb * (1 - cushionMask) + almohadillaSpec.rgb[2] * ratio * cushionMask;
        }
      } else if (config.mode === "polo" && backdrop && config.poloColor !== "BLANCO") {
        const lum = backdrop.luma[idx];
        const chroma = Math.max(br, bg, bb) - Math.min(br, bg, bb);
        const fabricMask = (1 - smoothstep(14, 28, chroma)) * smoothstep(110, 152, lum);
        const distTopBtn = Math.hypot(xr - 0.498, yr - 0.335);
        const distBotBtn = Math.hypot(xr - 0.498, yr - 0.455);
        const btnMask = Math.max(
          1 - smoothstep(0.014, 0.024, distTopBtn),
          1 - smoothstep(0.014, 0.024, distBotBtn),
        );
        const dyeWeight = fabricMask * (1 - btnMask);
        if (dyeWeight > 0.01) {
          const lumRatio = Math.max(0.28, Math.min(1.16, lum / 228));
          const tr = poloSpec.rgb[0] * lumRatio;
          const tg = poloSpec.rgb[1] * lumRatio;
          const tb = poloSpec.rgb[2] * lumRatio;
          br = br * (1 - dyeWeight) + tr * dyeWeight;
          bg = bg * (1 - dyeWeight) + tg * dyeWeight;
          bb = bb * (1 - dyeWeight) + tb * dyeWeight;
        }
      } else if (scene.renderMode === "signet" && config.selloMetal === "oro" && backdrop) {
        const lum = backdrop.luma[idx];
        if (lum > 38) {
          const tintFactor = Math.min(1, (lum - 38) / 85);
          const goldR = lum * 1.12;
          const goldG = lum * 0.89;
          const goldB = lum * 0.44;
          br = br * (1 - tintFactor) + goldR * tintFactor;
          bg = bg * (1 - tintFactor) + goldG * tintFactor;
          bb = bb * (1 - tintFactor) + goldB * tintFactor;
        }
      }

      const distLight = Math.hypot(xr - lightPos.x, yr - lightPos.y);
      const spotlight = 1 + Math.max(0, 1 - distLight * 1.55) * 0.2;
      br *= spotlight;
      bg *= spotlight;
      bb *= spotlight;

      const insideOval =
        proj.shape !== "oval" ||
        ((x - ovalCx) / ovalRx) * ((x - ovalCx) / ovalRx) + ((y - ovalCy) / ovalRy) * ((y - ovalCy) / ovalRy) <= 1;

      const u = ((x - boxLeft) / boxW) * size;
      const v = ((y - boxTop) / boxH) * size;

      const dispX = backdrop ? backdrop.foldDx[idx] * scene.lighting.displacementScale * 0.14 : 0;
      const dispY = backdrop ? backdrop.foldDy[idx] * scene.lighting.displacementScale * 0.14 : 0;

      const su = u + dispX;
      const sv = v + dispY;
      const shadowSample = insideOval
        ? sampleField(field.shadow, size, su - dynShadowX * (size / boxW), sv - dynShadowY * (size / boxH))
        : 0;

      if (
        shadowSample > 0.01 &&
        scene.renderMode !== "deboss" &&
        scene.renderMode !== "embroidery" &&
        scene.renderMode !== "painted_stencil" &&
        scene.renderMode !== "wrought_gate" &&
        scene.lighting.shadowOpacity > 0
      ) {
        const shadowDarken = shadowSample * scene.lighting.shadowOpacity;
        if (isBrasa) {
          br = br * (1 - shadowDarken * 0.72) + shadowSample * 95 * 0.65;
          bg = bg * (1 - shadowDarken * 0.85) + shadowSample * 24 * 0.45;
          bb = bb * (1 - shadowDarken * 0.92);
        } else {
          br *= 1 - shadowDarken * 0.76;
          bg *= 1 - shadowDarken * 0.76;
          bb *= 1 - shadowDarken * 0.76;
        }
      }

      const w = insideOval ? sampleField(field.height, size, su, sv) : 0;
      const edge = insideOval ? sampleField(field.edge, size, su, sv) : 0;
      const microOcc = insideOval ? sampleField(field.microOcclusion, size, su, sv) : 0;

      if (scene.renderMode === "embroidery" && microOcc > 0.02 && w < 0.88) {
        const crease = Math.max(0, microOcc - w * 0.85) * 0.42;
        br *= 1 - crease;
        bg *= 1 - crease;
        bb *= 1 - crease;
      } else if (scene.renderMode === "deboss" && microOcc > 0.02 && w < 0.92) {
        const toast = Math.max(0, microOcc - w * 0.88) * 0.3;
        br *= 1 - toast * 0.28;
        bg *= 1 - toast * 0.4;
        bb *= 1 - toast * 0.52;
      }

      if (w > 0.02) {
        let nxv = sampleField(field.nx, size, su, sv);
        let nyv = sampleField(field.ny, size, su, sv);
        let nzv = sampleField(field.nz, size, su, sv) || 1;
        let stitchWave = 0;
        let dome = 0;

        if (scene.renderMode === "deboss") {
          nxv = -nxv;
          nyv = -nyv;
        } else if (scene.renderMode === "embroidery") {
          const d = sampleField(field.dist, size, su, sv);
          dome = Math.sqrt(Math.max(0, 1 - (1 - d) * (1 - d)));
          const gx = sampleField(field.sobelX, size, su, sv);
          const gy = sampleField(field.sobelY, size, su, sv);
          const gLen = Math.hypot(gx, gy);
          const tx = gLen > 0.05 ? -gy / gLen : 0.707;
          const ty = gLen > 0.05 ? gx / gLen : 0.707;
          stitchWave = Math.sin((x * tx + y * ty) * 1.55);
          nxv = nxv * 0.85 + stitchWave * 0.3 * tx;
          nyv = nyv * 0.85 + stitchWave * 0.3 * ty;
          nzv = Math.max(0.2, nzv * 0.72 + dome * 0.35);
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

        if (scene.renderMode === "forged_steel") {
          const grain = backdrop ? (backdrop.luma[idx] - backdrop.meanLuma) * 0.44 : 0;
          const steelBase = (isBrasa ? 88 : 108) + grain;
          const edgeRim = edge * (38 + ndoth * 128);
          mr = steelBase * diff + spec * 245 + edgeRim;
          mg = (steelBase + 3) * diff + spec * 248 + edgeRim * 0.98;
          mb = (steelBase + 9) * diff + spec * 255 + edgeRim;
          if (isBrasa) {
            const heat = Math.min(1, edge * 1.38 + 0.14);
            mr = mr * (1 - heat * 0.72) + 255 * heat * 0.96;
            mg = mg * (1 - heat * 0.78) + (112 + edge * 92) * heat * 0.84;
            mb = mb * (1 - heat * 0.92) + 18 * heat * 0.3;
          }
        } else if (scene.renderMode === "painted_stencil") {
          const grainMul = backdrop ? Math.max(0.84, Math.min(1.06, backdrop.luma[idx] / Math.max(1, backdrop.meanLuma))) : 1;
          mr = 245 * grainMul;
          mg = 241 * grainMul;
          mb = 232 * grainMul;
        } else if (scene.renderMode === "wrought_gate") {
          const rim = edge * (22 + ndoth * 52);
          mr = 22 * diff + spec * 36 + rim;
          mg = 21 * diff + spec * 36 + rim;
          mb = 20 * diff + spec * 38 + rim;
        } else if (scene.renderMode === "embroidery") {
          const activeThread =
            config.mode === "polo"
              ? poloThreadSpec
              : config.mode === "almohadilla"
                ? almohadillaThreadSpec
                : config.mode === "sudadero"
                  ? sudaderoThreadSpec
                  : capoteThreadSpec;
          const foldMul = backdrop ? Math.max(0.62, Math.min(1.16, backdrop.luma[idx] / Math.max(1, backdrop.meanLuma))) : 1;
          const tone = Math.max(0, Math.min(1, 0.24 + dome * 0.48 + stitchWave * 0.14 + ndotl * 0.22));
          const tr = activeThread.shadowRgb[0] + (activeThread.baseRgb[0] - activeThread.shadowRgb[0]) * tone;
          const tg = activeThread.shadowRgb[1] + (activeThread.baseRgb[1] - activeThread.shadowRgb[1]) * tone;
          const tb = activeThread.shadowRgb[2] + (activeThread.baseRgb[2] - activeThread.shadowRgb[2]) * tone;
          const lit = Math.min(1.06, 0.78 + diff * 0.24) * foldMul;
          const specScale = config.mode === "polo" || config.mode === "almohadilla" ? 0.44 : 0.56;
          const rawR = tr * lit + activeThread.highlightRgb[0] * spec * specScale * foldMul;
          const rawG = tg * lit + activeThread.highlightRgb[1] * spec * specScale * foldMul;
          const rawB = tb * lit + activeThread.highlightRgb[2] * spec * specScale * foldMul;
          const edgeClothMix = (1 - dome) * 0.18 + 0.02;
          mr = rawR * (1 - edgeClothMix) + br * edgeClothMix;
          mg = rawG * (1 - edgeClothMix) + bg * edgeClothMix;
          mb = rawB * (1 - edgeClothMix) + bb * edgeClothMix;
        } else if (scene.renderMode === "deboss") {
          const upperLeftDark = Math.max(0, -(nxv * 0.707 + nyv * 0.707));
          const lowerRightRim = Math.max(0, nxv * 0.707 + nyv * 0.707) * (0.45 + 0.55 * ndotl);
          const cavity = 0.56 - upperLeftDark * 0.22;
          mr = br * cavity + lowerRightRim * 28;
          mg = bg * (cavity - 0.08) + lowerRightRim * 20;
          mb = bb * (cavity - 0.14) + lowerRightRim * 12;
        } else {
          if (config.selloMetal === "oro") {
            mr = 132 * diff + spec * 245;
            mg = 98 * diff + spec * 208;
            mb = 42 * diff + spec * 120;
          } else {
            mr = 115 * diff + spec * 230;
            mg = 118 * diff + spec * 234;
            mb = 124 * diff + spec * 242;
          }
        }

        const blend = scene.renderMode === "painted_stencil" ? w * 0.92 : w;
        br = br * (1 - blend) + mr * blend;
        bg = bg * (1 - blend) + mg * blend;
        bb = bb * (1 - blend) + mb * blend;
      }

      outData[p] = clampByte(br);
      outData[p + 1] = clampByte(bg);
      outData[p + 2] = clampByte(bb);
      outData[p + 3] = 255;
    }
  }

  ctx.putImageData(out, 0, 0);
  drawCanvasWatermark(ctx, size, lightSurface);
}

interface MaterialShowcaseCanvasProps {
  previewUrl: string;
  alt: string;
  config: MaterialShowcaseConfig;
}

export function MaterialShowcaseCanvas({ previewUrl, alt, config }: MaterialShowcaseCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [ironField, setIronField] = useState<IronField | null>(null);
  const [backdrop, setBackdrop] = useState<BackdropPixels | null>(null);
  const [lightPos, setLightPos] = useState<{ x: number; y: number }>({ x: 0.34, y: 0.28 });
  const [loupeEnabled, setLoupeEnabled] = useState(false);
  const [loupeActive, setLoupeActive] = useState(false);
  const [pointerRatio, setPointerRatio] = useState<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const [transitionKey, setTransitionKey] = useState(0);

  useEffect(() => {
    setTransitionKey((k) => k + 1);
  }, [
    config.mode,
    config.forjaState,
    config.almohadillaColor,
    config.almohadillaThread,
    config.poloColor,
    config.poloThread,
    config.capoteSatin,
    config.capoteThread,
    config.sudaderoThread,
    config.selloMetal,
  ]);

  useEffect(() => {
    if (config.mode === "tecnica") return;
    let cancelled = false;
    loadImageElement(previewUrl).then((img) => {
      if (cancelled || !img) return;
      const offscreen = document.createElement("canvas");
      offscreen.width = RENDER_SIZE;
      offscreen.height = RENDER_SIZE;
      const ctx = offscreen.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, RENDER_SIZE, RENDER_SIZE);
      const pixels = ctx.getImageData(0, 0, RENDER_SIZE, RENDER_SIZE).data;
      setIronField(buildIronField(pixels, RENDER_SIZE));
    });
    return () => {
      cancelled = true;
    };
  }, [previewUrl, config.mode]);

  useEffect(() => {
    const scene = MATERIAL_SCENES[config.mode];
    if (!scene.imagePath) {
      setBackdrop(null);
      return;
    }
    let cancelled = false;
    loadBackdropPixels(scene.imagePath, scene.fallbackImagePath).then((loaded) => {
      if (!cancelled) setBackdrop(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [config.mode]);

  useEffect(() => {
    if (config.mode === "tecnica" || !ironField || !canvasRef.current) return;
    const raf = window.requestAnimationFrame(() => {
      if (canvasRef.current && ironField) {
        renderSceneToCanvas(canvasRef.current, ironField, backdrop, config, lightPos);
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [ironField, backdrop, config, lightPos]);

  const updatePointerFromEvent = (event: React.PointerEvent<HTMLDivElement>) => {
    if (config.mode === "tecnica" || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.max(0.05, Math.min(0.95, (event.clientX - rect.left) / rect.width));
    const y = Math.max(0.05, Math.min(0.95, (event.clientY - rect.top) / rect.height));
    setLightPos({ x, y });
    setPointerRatio({ x, y });
  };

  if (config.mode === "tecnica") {
    return (
      <div className="relative flex aspect-square w-full items-center justify-center bg-forge-void p-4 sm:p-8">
        <img
          src={previewUrl}
          alt={alt}
          width={720}
          height={720}
          data-testid="v3-main-preview"
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  const loupeVisible = loupeEnabled || loupeActive;
  const loupeCanvasSrc = loupeVisible && canvasRef.current ? canvasRef.current : null;

  return (
    <div
      ref={containerRef}
      onPointerMove={updatePointerFromEvent}
      onPointerDown={(event) => {
        updatePointerFromEvent(event);
        setLoupeActive(true);
      }}
      onPointerUp={() => setLoupeActive(false)}
      onPointerCancel={() => setLoupeActive(false)}
      onPointerLeave={() => setLoupeActive(false)}
      style={{ touchAction: loupeVisible ? "none" : "pan-y" }}
      data-testid="v3-material-stage"
      className="group relative aspect-square w-full select-none overflow-hidden bg-[#0C0B0A]"
    >
      <canvas
        ref={canvasRef}
        width={RENDER_SIZE}
        height={RENDER_SIZE}
        aria-label={alt}
        data-testid="v3-material-canvas"
        className="h-full w-full object-cover"
      />
      <img
        src={previewUrl}
        alt={alt}
        width={720}
        height={720}
        data-testid="v3-main-preview"
        className={`pointer-events-none absolute inset-0 h-full w-full object-contain transition-opacity duration-300 ${
          ironField ? "opacity-0" : "opacity-100"
        }`}
      />
      <div
        key={transitionKey}
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#C89B63]/0 via-[#C89B63]/10 to-white/0 opacity-0 transition-opacity duration-300"
      />
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          setLoupeEnabled((previous) => !previous);
        }}
        aria-pressed={loupeEnabled}
        data-testid="v3-loupe-toggle"
        className="absolute right-2.5 top-2.5 inline-flex min-h-10 items-center gap-1.5 border border-[#C89B63]/50 bg-[#0C0B0A]/80 px-3 py-2 text-[0.62rem] uppercase tracking-[0.12em] text-[#F2E9DA] backdrop-blur-sm transition hover:border-[#C89B63] sm:right-3 sm:top-3"
      >
        {loupeEnabled ? <ZoomOut className="h-3.5 w-3.5 text-[#C89B63]" aria-hidden /> : <ZoomIn className="h-3.5 w-3.5 text-[#C89B63]" aria-hidden />}
        Lupa 2×
      </button>
      {loupeVisible && loupeCanvasSrc ? (
        <LoupeOverlay
          sourceCanvas={loupeCanvasSrc}
          xRatio={pointerRatio.x}
          yRatio={pointerRatio.y}
        />
      ) : null}
      <p className="pointer-events-none absolute bottom-3 left-3 bg-[#0C0B0A]/65 px-2 py-1 text-[0.54rem] uppercase tracking-[0.12em] text-[#F2E9DA]/80">
        Desliza o pulsa para luz y lupa
      </p>
    </div>
  );
}

function LoupeOverlay({
  sourceCanvas,
  xRatio,
  yRatio,
}: {
  sourceCanvas: HTMLCanvasElement;
  xRatio: number;
  yRatio: number;
}) {
  const zoomCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const zoom = zoomCanvasRef.current;
    if (!zoom) return;
    const ctx = zoom.getContext("2d");
    if (!ctx) return;
    const box = zoom.width;
    const srcSpan = Math.round(sourceCanvas.width / 2.2);
    const sx = Math.max(0, Math.min(sourceCanvas.width - srcSpan, Math.round(xRatio * sourceCanvas.width - srcSpan / 2)));
    const sy = Math.max(0, Math.min(sourceCanvas.height - srcSpan, Math.round(yRatio * sourceCanvas.height - srcSpan / 2)));
    ctx.clearRect(0, 0, box, box);
    ctx.drawImage(sourceCanvas, sx, sy, srcSpan, srcSpan, 0, 0, box, box);
  }, [sourceCanvas, xRatio, yRatio]);

  return (
    <div
      aria-hidden
      style={{
        left: `calc(${Math.min(78, Math.max(22, xRatio * 100))}% - 56px)`,
        top: `calc(${Math.min(78, Math.max(22, yRatio * 100))}% - 56px)`,
      }}
      className="pointer-events-none absolute h-28 w-28 overflow-hidden rounded-full border-2 border-[#C89B63] shadow-2xl"
    >
      <canvas ref={zoomCanvasRef} width={160} height={160} className="h-full w-full" />
    </div>
  );
}
