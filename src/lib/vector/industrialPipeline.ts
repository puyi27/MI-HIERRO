import sharp from "sharp";
import { optimize } from "svgo";
import { ColorMode, Hierarchical, PathSimplifyMode, vectorize } from "@neplex/vectorizer";
import { buildLaserDxf } from "@/lib/vector/dxfExporter";
import { buildTechnicalSheetPdf } from "@/lib/vector/technicalSheetPdf";

const TARGET_SIZE = 1024;
const MARGIN_RATIO = 0.1;
const ARTBOARD_SIZE = 1000;
const OUTPUT_SIZE = 4096;
const OUTPUT_DENSITY = 300;
const TRACE_TIMEOUT_MS = 25_000;
const BLACK_FILL = "#000000";
const IVORY_FILL = "#F2E9DA";
const DEFAULT_BASE_URL = "https://external.api.recraft.ai/v1";
const NUMBER_PATTERN = /-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi;

export type VectorizerSource = "recraft" | "neplex";

export interface IndustrialDelivery {
  blackSvg: string;
  ivorySvg: string;
  png4096: Buffer;
  pdf: Buffer;
  dxf: string;
  source: VectorizerSource;
}

export interface IndustrialPipelineOptions {
  forgeabilityIndex?: number | null;
  initials?: string | null;
  style?: string | null;
}

interface RecraftVectorizeEntry {
  b64_json?: string;
  url?: string;
}

interface RecraftVectorizePayload {
  b64_json?: string;
  data?: RecraftVectorizeEntry[];
  image?: RecraftVectorizeEntry;
}

interface ArtboardBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export class IndustrialPipelineError extends Error {
  readonly detail: string;

  constructor(detail: string) {
    super("La vectorización industrial no ha podido completarse");
    this.name = "IndustrialPipelineError";
    this.detail = detail;
  }
}

function otsuThreshold(pixels: Buffer): number {
  const histogram = new Array<number>(256).fill(0);
  for (const value of pixels) histogram[value] += 1;
  let totalSum = 0;
  for (let level = 0; level < 256; level += 1) totalSum += level * histogram[level];
  let backgroundWeight = 0;
  let backgroundSum = 0;
  let bestVariance = 0;
  let threshold = 127;
  for (let level = 0; level < 256; level += 1) {
    backgroundWeight += histogram[level];
    if (backgroundWeight === 0) continue;
    const foregroundWeight = pixels.length - backgroundWeight;
    if (foregroundWeight === 0) break;
    backgroundSum += level * histogram[level];
    const backgroundMean = backgroundSum / backgroundWeight;
    const foregroundMean = (totalSum - backgroundSum) / foregroundWeight;
    const variance = backgroundWeight * foregroundWeight * (backgroundMean - foregroundMean) ** 2;
    if (variance > bestVariance) {
      bestVariance = variance;
      threshold = level;
    }
  }
  return threshold;
}

export async function prepareMasterRaster(master: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(master)
    .flatten({ background: "#FFFFFF" })
    .greyscale()
    .resize(TARGET_SIZE, TARGET_SIZE, { fit: "inside" })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const threshold = otsuThreshold(data);
  const binary = Buffer.alloc(data.length);
  let minX = info.width;
  let minY = info.height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      const index = y * info.width + x;
      const ink = data[index] <= threshold;
      binary[index] = ink ? 0 : 255;
      if (!ink) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0 || maxY < 0) throw new IndustrialPipelineError("la lámina maestra no contiene tinta");

  const usable = Math.round(TARGET_SIZE * (1 - 2 * MARGIN_RATIO));
  const cropped = await sharp(binary, { raw: { width: info.width, height: info.height, channels: 1 } })
    .extract({ left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 })
    .png()
    .toBuffer();
  const resized = await sharp(cropped)
    .resize(usable, usable, { fit: "inside", background: "#FFFFFF" })
    .png()
    .toBuffer({ resolveWithObject: true });
  const left = Math.round((TARGET_SIZE - resized.info.width) / 2);
  const top = Math.round((TARGET_SIZE - resized.info.height) / 2);
  return sharp(resized.data)
    .extend({
      top,
      bottom: TARGET_SIZE - resized.info.height - top,
      left,
      right: TARGET_SIZE - resized.info.width - left,
      background: "#FFFFFF",
    })
    .png()
    .toBuffer();
}

function recraftBaseUrl(): string {
  return process.env.RECRAFT_API_BASE_URL?.trim().replace(/\/$/, "") || DEFAULT_BASE_URL;
}

async function traceWithRecraft(png: Buffer): Promise<string> {
  const apiKey = process.env.RECRAFT_API_KEY?.trim();
  if (!apiKey) throw new IndustrialPipelineError("RECRAFT_API_KEY no configurada");
  const response = await fetch(`${recraftBaseUrl()}/images/vectorize`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      image: png.toString("base64"),
      version: "v1_pro",
      shape_stacking: "cut_out",
      response_format: "b64_json",
    }),
    signal: AbortSignal.timeout(TRACE_TIMEOUT_MS),
  });
  if (!response.ok) throw new IndustrialPipelineError(`Recraft vectorize respondió ${response.status}`);
  const payload = (await response.json()) as RecraftVectorizePayload;
  const encoded = payload.image?.b64_json ?? payload.data?.[0]?.b64_json ?? payload.b64_json;
  if (encoded) return Buffer.from(encoded, "base64").toString("utf8");
  const remoteUrl = payload.image?.url ?? payload.data?.[0]?.url;
  if (!remoteUrl) throw new IndustrialPipelineError("Recraft no devolvió SVG");
  const svgResponse = await fetch(remoteUrl, { signal: AbortSignal.timeout(TRACE_TIMEOUT_MS) });
  if (!svgResponse.ok) throw new IndustrialPipelineError(`descarga SVG respondió ${svgResponse.status}`);
  return svgResponse.text();
}

async function traceWithNeplex(png: Buffer): Promise<string> {
  return vectorize(png, {
    colorMode: ColorMode.Binary,
    hierarchical: Hierarchical.Cutout,
    filterSpeckle: 4,
    colorPrecision: 6,
    layerDifference: 16,
    mode: PathSimplifyMode.Spline,
    cornerThreshold: 60,
    lengthThreshold: 4,
    maxIterations: 10,
    spliceThreshold: 45,
    pathPrecision: 2,
  });
}

function readArtboard(svg: string): ArtboardBox {
  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1];
  if (viewBox) {
    const values = viewBox.trim().split(/[\s,]+/).map(Number);
    if (values.length === 4 && values.every(Number.isFinite) && values[2] > 0 && values[3] > 0) {
      return { x: values[0], y: values[1], width: values[2], height: values[3] };
    }
  }
  const width = Number(/\swidth="([\d.]+)"/.exec(svg)?.[1] ?? 0);
  const height = Number(/\sheight="([\d.]+)"/.exec(svg)?.[1] ?? 0);
  return {
    x: 0,
    y: 0,
    width: width > 0 ? width : TARGET_SIZE,
    height: height > 0 ? height : TARGET_SIZE,
  };
}

function attributeOf(tag: string, name: string): string | null {
  const match = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
  return match ? match[1] : null;
}

function isWhiteFill(value: string): boolean {
  const normalized = value.trim().toLowerCase().replace(/\s+/g, "");
  return normalized === "#fff" || normalized === "#ffffff" || normalized === "white" || normalized === "rgb(255,255,255)";
}

function isHidden(tag: string): boolean {
  const display = attributeOf(tag, "display");
  const visibility = attributeOf(tag, "visibility");
  const opacity = attributeOf(tag, "opacity");
  const fillOpacity = attributeOf(tag, "fill-opacity");
  return (
    display === "none" || visibility === "hidden" || opacity === "0" || fillOpacity === "0"
  );
}

function roundNumber(value: number): string {
  return String(Math.round(value * 100) / 100);
}

function closeSubpaths(source: string): string {
  const normalized = source.replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim();
  if (!normalized) return "";
  const closed = normalized.replace(/([^Zz\s])\s*(?=[Mm])/g, "$1 Z ");
  return /[Zz]$/.test(closed) ? closed : `${closed} Z`;
}

function normalizePathData(source: string): string {
  const rounded = source.replace(NUMBER_PATTERN, (token) => roundNumber(Number(token)));
  return closeSubpaths(rounded);
}

function collectShapes(svg: string): string[] {
  const tags = svg.match(/<path\b[^>]*\/?>/g) ?? [];
  const shapes: string[] = [];
  for (const tag of tags) {
    if (isHidden(tag)) continue;
    const fill = attributeOf(tag, "fill");
    if (fill && (isWhiteFill(fill) || fill.trim().toLowerCase() === "none")) continue;
    const source = attributeOf(tag, "d");
    if (!source) continue;
    const pathData = normalizePathData(source);
    if (!pathData || !/[MLCQTSAHV]/i.test(pathData)) continue;
    const transform = attributeOf(tag, "transform");
    const fillRule = attributeOf(tag, "fill-rule");
    const cleanTransform = transform ? transform.replace(NUMBER_PATTERN, (token) => roundNumber(Number(token))) : null;
    shapes.push(
      `<path d="${pathData}"${cleanTransform ? ` transform="${cleanTransform}"` : ""}${
        fillRule ? ` fill-rule="${fillRule}"` : ""
      }/>`,
    );
  }
  return shapes;
}

export function sanitizeIndustrialSvg(source: string): string {
  const box = readArtboard(source);
  const optimized = optimize(source, { multipass: true, floatPrecision: 2 }).data;
  const shapes = collectShapes(optimized);
  if (shapes.length === 0) throw new IndustrialPipelineError("el SVG trazado no contiene contornos útiles");
  const scale = ARTBOARD_SIZE / Math.max(box.width, box.height);
  const translateX = (ARTBOARD_SIZE - box.width * scale) / 2 - box.x * scale;
  const translateY = (ARTBOARD_SIZE - box.height * scale) / 2 - box.y * scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><g fill="${BLACK_FILL}" transform="translate(${roundNumber(
    translateX,
  )} ${roundNumber(translateY)}) scale(${roundNumber(scale)})">${shapes.join("")}</g></svg>`;
}

function isTraceable(svg: string): boolean {
  try {
    sanitizeIndustrialSvg(svg);
    return true;
  } catch {
    return false;
  }
}

async function traceWithRecraftSafe(png: Buffer): Promise<string | null> {
  return traceWithRecraft(png).then(
    (svg) => (isTraceable(svg) ? svg : null),
    () => null,
  );
}

async function renderTransparentPng(svg: string): Promise<Buffer> {
  return sharp(Buffer.from(svg), { density: 384 })
    .resize(OUTPUT_SIZE, OUTPUT_SIZE, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .withMetadata({ density: OUTPUT_DENSITY })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

export async function buildIndustrialDelivery(
  master: Buffer,
  options: IndustrialPipelineOptions = {},
): Promise<IndustrialDelivery> {
  const prepared = await prepareMasterRaster(master);
  const recraftSvg = await traceWithRecraftSafe(prepared);
  const source: VectorizerSource = recraftSvg ? "recraft" : "neplex";
  const traced = recraftSvg ?? (await traceWithNeplex(prepared));
  const blackSvg = sanitizeIndustrialSvg(traced);
  const ivorySvg = blackSvg.split(BLACK_FILL).join(IVORY_FILL);
  const png4096 = await renderTransparentPng(blackSvg);
  const pdf = await buildTechnicalSheetPdf({
    forgeabilityIndex: options.forgeabilityIndex ?? null,
    initials: options.initials ?? null,
    style: options.style ?? null,
  });
  const dxf = buildLaserDxf(blackSvg);
  return { blackSvg, ivorySvg, png4096, pdf, dxf, source };
}
