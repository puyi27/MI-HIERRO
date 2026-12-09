"use client";

import { useEffect, useRef, useState } from "react";
import { ZoomIn, ZoomOut } from "lucide-react";
import {
  BURLADERO_PAINTS,
  CAPOTE_INKS,
  CAPOTE_THREADS,
  MATERIAL_SCENES,
  POLO_COLORS,
  extractIronWeightFromLuminance,
  smoothstep,
  type MaterialShowcaseConfig,
} from "@/lib/forge/materialScenes";

const RENDER_SIZE = 720;

interface IronField {
  size: number;
  height: Float32Array;
  nx: Float32Array;
  ny: Float32Array;
  nz: Float32Array;
  edge: Float32Array;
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

  const bevel1 = separableBlur(height, size, 2);
  const bevel = separableBlur(bevel1, size, 2);
  const shadow = separableBlur(bevel, size, 6);

  const nx = new Float32Array(len);
  const ny = new Float32Array(len);
  const nz = new Float32Array(len);
  const edge = new Float32Array(len);

  for (let y = 1; y < size - 1; y += 1) {
    for (let x = 1; x < size - 1; x += 1) {
      const idx = y * size + x;
      const gx = (bevel[idx + 1] - bevel[idx - 1]) * 3.6;
      const gy = (bevel[idx + size] - bevel[idx - size]) * 3.6;
      const inv = 1 / Math.sqrt(gx * gx + gy * gy + 1);
      nx[idx] = -gx * inv;
      ny[idx] = -gy * inv;
      nz[idx] = inv;
      edge[idx] = Math.min(1, Math.sqrt(gx * gx + gy * gy) * 0.9);
    }
  }

  return { size, height, nx, ny, nz, edge, shadow };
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

function loadBackdropPixels(src: string): Promise<BackdropPixels | null> {
  const existing = backdropCache.get(src);
  if (existing) return existing;

  const task = loadImageElement(src).then((img) => {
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

  backdropCache.set(src, task);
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

  const burladeroSpec = BURLADERO_PAINTS[config.burladeroPaint];
  const poloSpec = POLO_COLORS[config.poloColor];
  const poloThreadSpec = CAPOTE_THREADS[config.poloThread];
  const capoteInkSpec = CAPOTE_INKS[config.capoteInk];

  const dynShadowX =
    config.mode === "cancela"
      ? scene.lighting.shadowOffsetX + (0.45 - lightPos.x) * 20
      : scene.lighting.shadowOffsetX + (0.5 - lightPos.x) * 6;
  const dynShadowY =
    config.mode === "cancela"
      ? scene.lighting.shadowOffsetY + (0.42 - lightPos.y) * 20
      : scene.lighting.shadowOffsetY + (0.5 - lightPos.y) * 6;

  const isBrasa = config.mode === "forja" && config.forjaState === "brasa";
  const isPoloWhite = config.mode === "polo" && config.poloColor === "BLANCO";
  const lightSurface = config.mode === "cancela" || config.mode === "capote" || isPoloWhite;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = y * size + x;
      const p = idx * 4;

      let br = 30;
      let bg = 28;
      let bb = 26;
      if (backdrop) {
        br = backdrop.data[p];
        bg = backdrop.data[p + 1];
        bb = backdrop.data[p + 2];
      }

      if (config.mode === "polo" && backdrop && config.poloColor !== "BLANCO") {
        const lum = backdrop.luma[idx];
        const chroma = Math.max(br, bg, bb) - Math.min(br, bg, bb);
        const fabricMask = (1 - smoothstep(14, 28, chroma)) * smoothstep(110, 152, lum);
        const xr = x / size;
        const yr = y / size;
        const distTopBtn = Math.hypot(xr - 0.498, yr - 0.335);
        const distBotBtn = Math.hypot(xr - 0.498, yr - 0.455);
        const btnMask = Math.max(1 - smoothstep(0.014, 0.024, distTopBtn), 1 - smoothstep(0.014, 0.024, distBotBtn));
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
      } else if (config.mode === "sello" && config.selloMetal === "oro" && backdrop) {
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

      const distLight = Math.hypot(x / size - lightPos.x, y / size - lightPos.y);
      const spotlight = 1 + Math.max(0, 1 - distLight * 1.55) * 0.22;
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

      if (shadowSample > 0.01 && config.mode !== "cuero") {
        const shadowDarken = shadowSample * scene.lighting.shadowOpacity;
        if (isBrasa) {
          br = br * (1 - shadowDarken * 0.72) + shadowSample * 95 * 0.65;
          bg = bg * (1 - shadowDarken * 0.85) + shadowSample * 24 * 0.45;
          bb = bb * (1 - shadowDarken * 0.92);
        } else if (config.mode === "cancela") {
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

      if (config.mode === "cuero" && shadowSample > 0.02 && w < 0.95) {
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

        if (config.mode === "cuero") {
          nxv = -nxv * 0.85;
          nyv = -nyv * 0.85;
        } else if (config.mode === "polo") {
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

        if (config.mode === "forja") {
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
        } else if (config.mode === "burladero") {
          const woodGrain = backdrop ? (backdrop.luma[idx] - backdrop.meanLuma) * 0.24 : 0;
          const sunTone = 0.88 + ndotl * 0.14;
          mr = burladeroSpec.rgb[0] * sunTone + woodGrain * 0.4;
          mg = burladeroSpec.rgb[1] * sunTone + woodGrain * 0.4;
          mb = burladeroSpec.rgb[2] * sunTone + woodGrain * 0.4;
        } else if (config.mode === "capote") {
          const canvasGrain = backdrop ? (backdrop.luma[idx] - backdrop.meanLuma) * 0.26 : 0;
          const weaveLum = Math.max(0.74, Math.min(1.06, backdrop ? backdrop.luma[idx] / 210 : 1));
          mr = (capoteInkSpec.rgb[0] + canvasGrain * 0.35) * weaveLum;
          mg = (capoteInkSpec.rgb[1] + canvasGrain * 0.35) * weaveLum;
          mb = (capoteInkSpec.rgb[2] + canvasGrain * 0.35) * weaveLum;
        } else if (config.mode === "polo") {
          const cordContrast = 0.88 + stitchWave * 0.14;
          const microWeave = backdrop ? (backdrop.luma[idx] - backdrop.meanLuma) * 0.06 : 0;
          const edgeShade = 1 - edge * 0.16;
          mr = (poloThreadSpec.baseRgb[0] * diff * cordContrast + poloThreadSpec.highlightRgb[0] * spec * 0.62) * edgeShade + microWeave;
          mg = (poloThreadSpec.baseRgb[1] * diff * cordContrast + poloThreadSpec.highlightRgb[1] * spec * 0.62) * edgeShade + microWeave;
          mb = (poloThreadSpec.baseRgb[2] * diff * cordContrast + poloThreadSpec.highlightRgb[2] * spec * 0.62) * edgeShade + microWeave;
        } else if (config.mode === "cuero") {
          const innerRim = Math.max(0, (nxv * lx + nyv * ly) * 0.65);
          mr = br * 0.44 * (0.68 + ndotl * 0.35 + innerRim * 0.25);
          mg = bg * 0.34 * (0.64 + ndotl * 0.32 + innerRim * 0.2);
          mb = bb * 0.26 * (0.6 + ndotl * 0.28 + innerRim * 0.15);
        } else if (config.mode === "sello") {
          if (config.selloMetal === "oro") {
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
  }, [config.mode, config.forjaState, config.capoteSatin, config.capoteThread, config.selloMetal]);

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
    const imagePath = MATERIAL_SCENES[config.mode].imagePath;
    if (!imagePath) {
      setBackdrop(null);
      return;
    }
    let cancelled = false;
    loadBackdropPixels(imagePath).then((loaded) => {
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
