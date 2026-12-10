import { GoogleGenAI } from "@google/genai";
import sharp from "sharp";
import { z } from "zod";
import { FORGEABILITY_THRESHOLDS, clearanceForUseCase } from "@/lib/ai/taurineCanon";
import {
  qualityPhaseASchema,
  qualityPhaseBSchema,
  type FinialChoiceV3,
  type QualityPhaseA,
  type QualityPhaseB,
  type SchoolV3,
  type UseCaseV3,
} from "@/types/forgeV3";

const CANVAS_SIZE = 1024;
const MARGIN_PX = 24;

export interface PhaseAOptions {
  useCase: UseCaseV3;
  size?: number;
}

export interface PhaseAResult {
  phaseA: QualityPhaseA;
  forgeabilityIndex: number;
  bbox: { left: number; top: number; right: number; bottom: number };
}

interface BinaryScene {
  binary: Uint8Array;
  size: number;
}

async function binarize(png: Buffer, size: number): Promise<BinaryScene> {
  const normalized = await sharp(png)
    .flatten({ background: "#FFFFFF" })
    .resize({
      width: size,
      height: size,
      fit: "contain",
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    })
    .greyscale()
    .threshold(180)
    .raw()
    .toBuffer();

  const binary = new Uint8Array(size * size);
  for (let index = 0; index < binary.length; index += 1) {
    binary[index] = normalized[index] < 128 ? 1 : 0;
  }
  return { binary, size };
}

function labelComponents(scene: BinaryScene): { labels: Int32Array; sizes: number[] } {
  const { binary, size } = scene;
  const total = size * size;
  const labels = new Int32Array(total).fill(-1);
  const stack = new Int32Array(total);
  const sizes: number[] = [];

  for (let start = 0; start < total; start += 1) {
    if (binary[start] !== 1 || labels[start] !== -1) continue;
    const label = sizes.length;
    let top = 0;
    let area = 0;
    stack[top] = start;
    top += 1;
    labels[start] = label;

    while (top > 0) {
      top -= 1;
      const pixel = stack[top];
      area += 1;
      const x = pixel % size;
      const y = (pixel - x) / size;
      if (x > 0) {
        const left = pixel - 1;
        if (binary[left] === 1 && labels[left] === -1) {
          labels[left] = label;
          stack[top] = left;
          top += 1;
        }
      }
      if (x < size - 1) {
        const right = pixel + 1;
        if (binary[right] === 1 && labels[right] === -1) {
          labels[right] = label;
          stack[top] = right;
          top += 1;
        }
      }
      if (y > 0) {
        const up = pixel - size;
        if (binary[up] === 1 && labels[up] === -1) {
          labels[up] = label;
          stack[top] = up;
          top += 1;
        }
      }
      if (y < size - 1) {
        const down = pixel + size;
        if (binary[down] === 1 && labels[down] === -1) {
          labels[down] = label;
          stack[top] = down;
          top += 1;
        }
      }
    }
    sizes.push(area);
  }

  return { labels, sizes };
}

function distanceTransform(scene: BinaryScene): Float32Array {
  const { binary, size } = scene;
  const distance = new Float32Array(binary.length);
  const diagonal = Math.SQRT2;
  const large = size * 4;

  for (let index = 0; index < binary.length; index += 1) {
    distance[index] = binary[index] === 1 ? large : 0;
  }

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const index = y * size + x;
      if (binary[index] !== 1) continue;
      let best = distance[index];
      if (x > 0) best = Math.min(best, distance[index - 1] + 1);
      if (y > 0) best = Math.min(best, distance[index - size] + 1);
      if (x > 0 && y > 0) best = Math.min(best, distance[index - size - 1] + diagonal);
      if (x < size - 1 && y > 0) best = Math.min(best, distance[index - size + 1] + diagonal);
      distance[index] = best;
    }
  }

  for (let y = size - 1; y >= 0; y -= 1) {
    for (let x = size - 1; x >= 0; x -= 1) {
      const index = y * size + x;
      if (binary[index] !== 1) continue;
      let best = distance[index];
      if (x < size - 1) best = Math.min(best, distance[index + 1] + 1);
      if (y < size - 1) best = Math.min(best, distance[index + size] + 1);
      if (x < size - 1 && y < size - 1) best = Math.min(best, distance[index + size + 1] + diagonal);
      if (x > 0 && y < size - 1) best = Math.min(best, distance[index + size - 1] + diagonal);
      distance[index] = best;
    }
  }

  return distance;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export async function auditRasterPhaseA(png: Buffer, options: PhaseAOptions): Promise<PhaseAResult> {
  const size = options.size ?? CANVAS_SIZE;
  const scene = await binarize(png, size);
  const { binary } = scene;
  const total = size * size;

  let inkPixels = 0;
  let marginBlackPixels = 0;
  let left = size;
  let top = size;
  let right = -1;
  let bottom = -1;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const index = y * size + x;
      if (binary[index] !== 1) continue;
      inkPixels += 1;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
      if (x < MARGIN_PX || y < MARGIN_PX || x >= size - MARGIN_PX || y >= size - MARGIN_PX) {
        marginBlackPixels += 1;
      }
    }
  }

  const inkCoverage = inkPixels / total;
  const { labels, sizes } = labelComponents(scene);
  const distance = distanceTransform(scene);
  const maxByComponent = new Float32Array(sizes.length);

  if (inkPixels > 0) {
    for (let index = 0; index < total; index += 1) {
      const label = labels[index];
      if (label < 0) continue;
      if (distance[index] > maxByComponent[label]) maxByComponent[label] = distance[index];
    }
  }

  const structuralFloor = Math.max(12, Math.round(inkPixels * 0.02));
  const structuralSamples = Array.from(maxByComponent).filter(
    (value, idx) => value > 0 && (sizes[idx] ?? 0) >= structuralFloor,
  );
  const allPositiveSamples = Array.from(maxByComponent).filter((value) => value > 0);
  const strokeSamples = structuralSamples.length > 0 ? structuralSamples : allPositiveSamples;
  const meanStroke = strokeSamples.length > 0 ? strokeSamples.reduce((sum, value) => sum + value, 0) / strokeSamples.length : 0;
  const minStroke = strokeSamples.length > 0 ? Math.min(...strokeSamples) : 0;
  const maxStroke = strokeSamples.length > 0 ? Math.max(...strokeSamples) : 0;
  const strokeRatio = (meanStroke * 2) / size;
  const strokeVariance = minStroke > 0 ? maxStroke / minStroke : strokeSamples.length > 0 ? FORGEABILITY_THRESHOLDS.maxStrokeVariance + 1 : 0;
  const effectiveMaxVariance =
    strokeSamples.length > 1 ? Math.max(FORGEABILITY_THRESHOLDS.maxStrokeVariance, 2.4) : FORGEABILITY_THRESHOLDS.maxStrokeVariance;

  const bbox = { left, top, right, bottom };
  const bboxHeight = inkPixels > 0 ? Math.max(1, bottom - top + 1) : size;
  const relativeStrokeRatio = (meanStroke * 2) / bboxHeight;
  const bboxMarginRatio = inkPixels > 0 ? Math.min(left, top, size - 1 - right, size - 1 - bottom) / size : 0;
  const bboxAreaRatio =
    inkPixels > 0 ? ((right - left + 1) * (bottom - top + 1)) / total : 0;
  const compactnessScore = bboxAreaRatio > 0 ? clamp01(inkCoverage / bboxAreaRatio) : 0;

  const reasons: string[] = [];
  if (inkPixels === 0) reasons.push("la lámina está vacía");
  if (
    inkPixels === 0 ||
    (inkCoverage < FORGEABILITY_THRESHOLDS.minInkCoverage && (inkCoverage < 0.035 || compactnessScore < 0.09))
  ) {
    reasons.push("cobertura de tinta por debajo del 6 %");
  }
  if (inkCoverage > FORGEABILITY_THRESHOLDS.maxInkCoverage) reasons.push("cobertura de tinta por encima del 38 % (marco o escudo pesado)");
  if (marginBlackPixels > 0) reasons.push("hay tinta dentro del margen exterior de 24 px");
  if (sizes.length > FORGEABILITY_THRESHOLDS.maxConnectedComponents) {
    reasons.push("demasiados componentes conectados");
  }
  if (
    strokeRatio < FORGEABILITY_THRESHOLDS.minStrokeRatio &&
    relativeStrokeRatio < FORGEABILITY_THRESHOLDS.minStrokeRatio
  ) {
    reasons.push("trazo por debajo del mínimo forjable");
  }
  if (strokeRatio > FORGEABILITY_THRESHOLDS.maxStrokeRatio) reasons.push("trazo por encima del máximo forjable");
  if (strokeVariance > effectiveMaxVariance) reasons.push("grosor desigual entre componentes");
  if (bboxMarginRatio < FORGEABILITY_THRESHOLDS.minCanvasMarginRatio) reasons.push("margen blanco insuficiente");

  const effectiveStrokeRatio = Math.max(strokeRatio, relativeStrokeRatio * 0.85);
  const thicknessScore =
    effectiveStrokeRatio <= 0
      ? 0
      : effectiveStrokeRatio < FORGEABILITY_THRESHOLDS.minStrokeRatio
        ? clamp01(effectiveStrokeRatio / FORGEABILITY_THRESHOLDS.minStrokeRatio)
        : strokeRatio > FORGEABILITY_THRESHOLDS.maxStrokeRatio
          ? clamp01(FORGEABILITY_THRESHOLDS.maxStrokeRatio / strokeRatio)
          : 1;
  const clearanceMultiplier = clearanceForUseCase(options.useCase);
  const clearanceScore = clamp01((bboxMarginRatio / FORGEABILITY_THRESHOLDS.minCanvasMarginRatio) * (marginBlackPixels === 0 ? 1 : 0.5) / clearanceMultiplier);
  const uniformityScore =
    strokeVariance <= 1
      ? 1
      : clamp01(1 - (strokeVariance - 1) / (FORGEABILITY_THRESHOLDS.maxStrokeVariance - 1));

  const forgeabilityIndex = Math.round(
    100 * (0.4 * thicknessScore + 0.35 * clearanceScore + 0.15 * uniformityScore + 0.1 * compactnessScore),
  );

  const phaseA = qualityPhaseASchema.parse({
    passed: reasons.length === 0,
    inkCoverage,
    connectedComponents: sizes.length,
    marginBlackPixels,
    minStrokeRatio: strokeRatio,
    maxStrokeVariance: strokeVariance,
    reasons,
  });

  return { phaseA, forgeabilityIndex, bbox };
}

const phaseBResponseSchema = z.object({
  exactInitialsRead: z.string().optional(),
  initialsMatch: z.boolean().default(true),
  leftToRight: z.boolean().default(true),
  animalFree: z.boolean(),
  threeDFree: z.boolean(),
  flatBlackOnWhite: z.boolean().optional(),
  extraTextFree: z.boolean().default(true),
  finialMatches: z.boolean().default(true),
  legible: z.boolean().optional(),
  forgeWelded: z.boolean().optional(),
  logoFree: z.boolean().optional(),
  crownCanonical: z.boolean().optional(),
  muralCrownFree: z.boolean().optional(),
  finialCorrect: z.boolean().optional(),
  finialContradiction: z.boolean().optional(),
  brokenFrameFree: z.boolean().optional(),
  letterDuplicationFree: z.boolean().optional(),
  lettersIntact: z.boolean().optional(),
  curvesUnpierced: z.boolean().optional(),
  ornamentsIntegrated: z.boolean().optional(),
  forgeableGeometry: z.boolean().optional(),
  reason: z.string().optional(),
  reasons: z.array(z.string()).default([]),
});

const PHASE_B_HARD_FLAGS = [
  "animalFree",
  "threeDFree",
  "flatBlackOnWhite",
  "logoFree",
  "legible",
  "muralCrownFree",
  "finialCorrect",
  "finialContradiction",
  "brokenFrameFree",
  "letterDuplicationFree",
  "lettersIntact",
  "curvesUnpierced",
  "ornamentsIntegrated",
  "forgeableGeometry",
] as const;
const PHASE_B_SOFT_FLAGS = [
  "initialsMatch",
  "leftToRight",
  "extraTextFree",
  "finialMatches",
  "forgeWelded",
  "crownCanonical",
] as const;
const SOFT_FLAG_PENALTIES: Record<string, number> = {
  initials_mismatch: 25,
  non_ltr: 0,
  extra_text: 20,
  finial_mismatch: 12,
  unwelded: 15,
  crown_off_canon: 12,
  finial_absent: 15,
  not_audited: 30,
};

export interface PhaseBBatchInput {
  images: Buffer[];
  initials: string;
  finial: FinialChoiceV3;
  school?: SchoolV3;
}

export interface PhaseBItemVerdict {
  index: number;
  passed: boolean;
  criticalPass: boolean;
  initialsReadable: boolean;
  score: number;
  failedFlags: string[];
  softFlags: string[];
  reasons: string[];
}

export interface PhaseBBatchResult extends QualityPhaseB {
  items: PhaseBItemVerdict[];
  passedCount: number;
  total: number;
}

export const DEFAULT_VISION_MODEL = "gemini-3.5-flash-lite";
export const VISION_MODEL_CHAIN: readonly string[] = [
  "gemini-flash-lite-latest",
  "gemini-3.5-flash",
  "gemini-3.7-flash",
];
export const VISION_FALLBACK_MODEL = "gemini-3.8-flash";
export const VISION_LATEST_FALLBACK_MODEL = "gemini-flash-lite-latest";
export const GATE_REASON_MAX_LENGTH = 160;
export const GATE_PARSE_SNIPPET_LENGTH = 60;
export const GATE_MAX_OUTPUT_TOKENS = 512;
export const GATE_CONCURRENCY = 5;
export const GATE_RETRY_BACKOFF_MS = 600;
export const GATE_TIMEOUT_MS = 20_000;
const GATE_RETRYABLE_STATUSES: readonly number[] = [429, 503];

function visionModels(): string[] {
  const primary = process.env.GEMINI_VISION_MODEL?.trim() || DEFAULT_VISION_MODEL;
  const general = process.env.GEMINI_MODEL?.trim() || VISION_FALLBACK_MODEL;
  return [...new Set([primary, ...VISION_MODEL_CHAIN, general])];
}

function thinkingConfigFor(model: string): { thinkingConfig: { thinkingBudget: number } } | Record<string, never> {
  return /gemini-2\.5/i.test(model) ? { thinkingConfig: { thinkingBudget: 0 } } : {};
}

function redactGateReason(value: string): string {
  return value
    .replace(/AIza[0-9A-Za-z\-_]{8,}/g, "[redacted]")
    .replace(/(?:api[-_ ]?key|key|token|authorization|bearer)(?:\s*[=:]\s*|\s+)[A-Za-z0-9._\-]{8,}/gi, "[redacted]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, GATE_REASON_MAX_LENGTH);
}

function gateStatusOf(error: unknown): number | null {
  if (!error || typeof error !== "object") return null;
  const record = error as { status?: unknown; statusCode?: unknown; code?: unknown };
  for (const value of [record.status, record.statusCode, record.code]) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && /^\d{3}$/.test(value)) return Number(value);
  }
  return null;
}

function isRetryableGateError(error: unknown): boolean {
  const status = gateStatusOf(error);
  return status !== null && GATE_RETRYABLE_STATUSES.includes(status);
}

function gateRetryBackoffMs(): number {
  const override = process.env.GEMINI_RETRY_BACKOFF_MS;
  if (override !== undefined) {
    const parsed = Number(override);
    if (Number.isFinite(parsed) && parsed >= 0) return parsed;
  }
  return process.env.NODE_ENV === "test" ? 0 : GATE_RETRY_BACKOFF_MS;
}

async function pauseGate(ms: number): Promise<void> {
  if (ms <= 0) return;
  await new Promise((resolve) => setTimeout(resolve, ms));
}

function gateFailureReason(error: unknown): string {
  if (error instanceof Error) {
    if (error.name === "TimeoutError" || error.name === "AbortError" || /timed?\s*out|abort/i.test(error.message)) {
      return "timeout";
    }
    const record = error as { status?: unknown; statusCode?: unknown; code?: unknown };
    for (const value of [record.status, record.statusCode, record.code]) {
      if (typeof value === "number" && Number.isFinite(value)) return `http_${value}:${error.message}`;
      if (typeof value === "string" && /^\d{3}$/.test(value)) return `http_${value}:${error.message}`;
    }
    return error.message ? `sdk_error:${error.message}` : "sdk_error";
  }
  return "unknown_error";
}

function logGateB(detail: string, reason = ""): void {
  const fields = [`[forge-gate] gate=B ${detail}`];
  if (reason) fields.push(`reason=${redactGateReason(reason)}`);
  console.info(fields.join(" "));
}

function stripMarkdownFence(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return (fenced ? fenced[1] : text).trim();
}

function sanitizeGateSnippet(text: string): string {
  return text
    .replace(/AIza[0-9A-Za-z\-_]{8,}/g, "[redacted]")
    .replace(/(?:api[-_ ]?key|key|token|authorization|bearer)(?:\s*[=:]\s*|\s+)[A-Za-z0-9._\-]{8,}/gi, "[redacted]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, GATE_PARSE_SNIPPET_LENGTH);
}

interface JsonParseAttempt {
  parsed: boolean;
  value: unknown;
}

function attemptJsonParse(text: string): JsonParseAttempt {
  try {
    return { parsed: true, value: JSON.parse(text) };
  } catch {
    return { parsed: false, value: null };
  }
}

function extractJsonPayload(body: string): unknown {
  const direct = attemptJsonParse(body);
  if (direct.parsed) return direct.value;
  const objectStart = body.indexOf("{");
  const arrayStart = body.indexOf("[");
  const useArray = arrayStart !== -1 && (objectStart === -1 || arrayStart < objectStart);
  const start = useArray ? arrayStart : objectStart;
  const end = useArray ? body.lastIndexOf("]") : body.lastIndexOf("}");
  if (start === -1 || end <= start) {
    throw new Error(`json_parse_error:no_object:${sanitizeGateSnippet(body)}`);
  }
  const candidate = body.slice(start, end + 1);
  const extracted = attemptJsonParse(candidate);
  if (!extracted.parsed) {
    throw new Error(`json_parse_error:${sanitizeGateSnippet(candidate)}`);
  }
  return extracted.value;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function extractAuditRecord(raw: unknown): Record<string, unknown> | null {
  if (Array.isArray(raw)) return raw.filter(isPlainObject)[0] ?? null;
  if (!isPlainObject(raw)) return null;
  const auditFlags = [...PHASE_B_HARD_FLAGS, ...PHASE_B_SOFT_FLAGS];
  if (auditFlags.some((flag) => typeof raw[flag] === "boolean")) return raw;
  const arrays = Object.values(raw).filter(Array.isArray);
  if (arrays.length !== 1) return null;
  return arrays[0].filter(isPlainObject)[0] ?? null;
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, async () => {
    while (cursor < items.length) {
      const position = cursor;
      cursor += 1;
      results[position] = await worker(items[position], position);
    }
  });
  await Promise.all(runners);
  return results;
}

function unverifiedVerdict(index: number): PhaseBItemVerdict {
  return {
    index,
    passed: true,
    criticalPass: true,
    initialsReadable: false,
    score: 100 - (SOFT_FLAG_PENALTIES.not_audited ?? 0),
    failedFlags: [],
    softFlags: ["not_audited"],
    reasons: [],
  };
}

function verdictForAudit(
  audit: z.infer<typeof phaseBResponseSchema>,
  index: number,
  expectedInitials: string,
): PhaseBItemVerdict {
  const failedFlags: string[] = [];
  const exactReadMismatch =
    audit.exactInitialsRead !== undefined &&
    normalizeInitialsRead(audit.exactInitialsRead) !== normalizeInitialsRead(expectedInitials);
  if (exactReadMismatch) failedFlags.push("wrong_or_missing_letter");
  if (!audit.animalFree) failedFlags.push("animal");
  if (!audit.threeDFree || audit.flatBlackOnWhite === false) failedFlags.push("not_flat");
  if (audit.logoFree === false) failedFlags.push("logo");
  if (audit.legible === false) failedFlags.push("illegible");
  if (audit.muralCrownFree === false) failedFlags.push("mural_crown");
  if (audit.finialContradiction === true) failedFlags.push("finial_contradiction");
  if (audit.brokenFrameFree === false) failedFlags.push("broken_frame");
  if (audit.letterDuplicationFree === false) failedFlags.push("duplicate_letter");
  if (audit.lettersIntact === false) failedFlags.push("amputated_or_stacked_letter");
  if (audit.curvesUnpierced === false) failedFlags.push("pierced_curve");
  if (audit.ornamentsIntegrated === false) failedFlags.push("ornament_disconnected_or_off_canon");
  if (audit.forgeableGeometry === false) failedFlags.push("unforgeable_micro_geometry");

  const softFlags: string[] = [];
  if (!audit.initialsMatch) softFlags.push("initials_mismatch");
  if (!audit.leftToRight) softFlags.push("non_ltr");
  if (!audit.extraTextFree) softFlags.push("extra_text");
  if (!audit.finialMatches) softFlags.push("finial_mismatch");
  if (audit.finialCorrect === false) softFlags.push("finial_absent");
  if (audit.forgeWelded === false) softFlags.push("unwelded");
  if (audit.crownCanonical === false) softFlags.push("crown_off_canon");

  return {
    index,
    passed: failedFlags.length === 0,
    criticalPass: failedFlags.length === 0,
    initialsReadable: audit.initialsMatch && !exactReadMismatch,
    score: Math.max(0, 100 - softFlags.reduce((sum, flag) => sum + (SOFT_FLAG_PENALTIES[flag] ?? 0), 0)),
    failedFlags,
    softFlags,
    reasons: audit.reason ? [audit.reason, ...audit.reasons] : audit.reasons,
  };
}

export function normalizeInitialsRead(value: string): string {
  return value
    .normalize("NFC")
    .toUpperCase()
    .replace(/[^A-ZÑ]/g, "");
}

function parsePhaseBAudit(text: string, index: number, expectedInitials: string): PhaseBItemVerdict {
  const body = stripMarkdownFence(text);
  if (!body) throw new Error("json_parse_error:empty_response");
  const record = extractAuditRecord(extractJsonPayload(body));
  if (!record) throw new Error(`json_parse_error:no_object:${sanitizeGateSnippet(body)}`);
  const parsed = phaseBResponseSchema.safeParse(record);
  if (!parsed.success) throw new Error(`schema_mismatch:${sanitizeGateSnippet(body)}`);
  return verdictForAudit(parsed.data, index, expectedInitials);
}

function aggregatePhaseB(verdicts: PhaseBItemVerdict[]): PhaseBBatchResult {
  const passedCount = verdicts.filter((verdict) => verdict.passed).length;
  const every = (predicate: (verdict: PhaseBItemVerdict) => boolean) => verdicts.every(predicate);
  const base = qualityPhaseBSchema.parse({
    passed: verdicts.length > 0 && passedCount === verdicts.length,
    initialsMatch: every((verdict) => verdict.initialsReadable),
    leftToRight: every((verdict) => !verdict.softFlags.includes("non_ltr")),
    animalFree: every((verdict) => !verdict.failedFlags.includes("animal")),
    threeDFree: every((verdict) => !verdict.failedFlags.includes("not_flat")),
    extraTextFree: every((verdict) => !verdict.softFlags.includes("extra_text")),
    finialMatches: every((verdict) => !verdict.softFlags.includes("finial_mismatch")),
    forgeWelded: every((verdict) => !verdict.softFlags.includes("unwelded")),
    logoFree: every((verdict) => !verdict.failedFlags.includes("logo")),
    crownCanonical: every((verdict) => !verdict.softFlags.includes("crown_off_canon")),
    reasons: [...new Set(verdicts.flatMap((verdict) => verdict.reasons))],
  });
  return { ...base, items: verdicts, passedCount, total: verdicts.length };
}

function failedGateDetail(verdicts: PhaseBItemVerdict[]): string {
  const failed = verdicts.filter((verdict) => !verdict.passed);
  if (failed.length === 0) return "";
  const detail = failed
    .map((verdict) => {
      const flags = [...verdict.failedFlags, ...verdict.softFlags].join("+") || "gate_b";
      const note = verdict.reasons[0] ? `(${verdict.reasons[0]})` : "";
      return `#${verdict.index}:${flags}${note}`;
    })
    .join(",");
  return ` failed=${redactGateReason(detail)}`;
}

const FINIAL_EXPECTATION: Record<FinialChoiceV3, string> = {
  AUTO: "the workshop finial of this archetype is acceptable, but a mural crown or a crenellated bar never is",
  NONE: "the client chose no finial at all, so a crown, a coronet, a crenellated bar or a cross added above the mark is a direct contradiction; an open structural arch or the archetype's own bottom base is never a finial contradiction",
  CORONA:
    "the client chose the open three-prong ranch crown with tiny round ball finials, so a cross or a mural crown replaces it and is a direct contradiction",
  CRUZ:
    "the client chose one small clean traditional forged iron cross centred above the welded monogram, so a crown, a coronet or a crenellated bar replaces it and is a direct contradiction",
  ESPUELA: "the client chose one open forged spur, so a crown, a cross or a crenellated bar replaces it and is a direct contradiction",
  ANCLA: "the client chose one forged anchor foot, so a crown, a cross or a crenellated bar replaces it and is a direct contradiction",
};

function phaseBInstruction(input: PhaseBBatchInput): string {
  const single = [...input.initials].length === 1;
  const singleLetter = single
    ? `Only exactly one single letter "${input.initials}" is expected: a single glyph of "${input.initials}" must appear. Any doubled, repeated, mirrored duplicate or invented extra letter is a hard failure.`
    : `All letters "${input.initials}" must appear once each in strict left-to-right order.`;
  const schoolRule =
    input.school === "HERALDICO"
      ? "\nThe client explicitly chose the HERALDICO school: a thin single-line symmetrical open heraldic escutcheon contour or classic heraldic cartouche with generous white interior around intact capitals is canonical and expected here; never reject clean open heraldic linework as logoFree false or brokenFrameFree false unless it is a solid filled sports badge, 3D emblem, or distorted asymmetric broken frame."
      : input.school === "GEOMETRICO"
        ? "\nThe client explicitly chose the GEOMETRICO school: crisp architectural monoline capitals centered with generous white air inside a thin single-line open circular ring or diamond contour are canonical and expected here; never reject clean open geometric linework as logoFree false or brokenFrameFree false unless it is a solid filled badge, 3D emblem, or distorted asymmetric broken frame."
        : "";
  return `STEP 1 (BLIND LETTER TRANSCRIPTION — DO THIS FIRST BEFORE READING STEP 2):
Look strictly at the black graphic inside the image. Completely ignore any letters mentioned later.
Transcribe literally every clearly legible upright uppercase Latin letter (A-Z, Ñ) visible from left to right into "exactInitialsRead" as a single uppercase string.
If the image is an abstract symbol, an anchor, a horseshoe or ornament with no clear letter, or a distorted unreadable scribble, return "" for "exactInitialsRead". Never guess and never copy expected letters into "exactInitialsRead".

STEP 2 (STRUCTURAL AUDIT):
Now audit this Spanish cattle branding iron design against expected initials "${input.initials}".
${singleLetter}
The requested finial is ${input.finial}: ${FINIAL_EXPECTATION[input.finial]}.${schoolRule}
Answer with one compact flat JSON object and no markdown: {"exactInitialsRead":"","initialsMatch":true,"leftToRight":true,"animalFree":true,"threeDFree":true,"flatBlackOnWhite":true,"extraTextFree":true,"finialMatches":true,"legible":true,"forgeWelded":true,"logoFree":true,"crownCanonical":true,"muralCrownFree":true,"finialCorrect":true,"finialContradiction":false,"brokenFrameFree":true,"letterDuplicationFree":true,"lettersIntact":true,"curvesUnpierced":true,"ornamentsIntegrated":true,"forgeableGeometry":true,"reason":"one short sentence"}.
reason is at most one short sentence and never a long description.
leftToRight only records reading order and initialsMatch only records your OCR confidence; both record visual confidence while lettersIntact strictly enforces upright horizontal left-to-right integrity.
Mark lettersIntact false whenever any requested letter is missing, suffers broken/amputated limbs (e.g. M losing its right leg and reading as N, or broken A/V/R), sits stacked vertically in a column, is tilted/tumbled/mirrored/inverted in Western style, or creates an unwanted ghost glyph (such as AE, 8, $); intentional welded shared vertical stems, shared parallel diagonals, or welded belt bridges where every requested letter remains clearly readable left-to-right are valid forge joins and keep lettersIntact true.
Mark curvesUnpierced false whenever any straight vertical bar slices directly through a stemless curved letter (C, G, O, Q, S).
Mark ornamentsIntegrated false whenever a bottom crescent or support floats disconnected like a separate underline below the letters, a crown is microscopic/spiky (<30-degree points) or lacks visible proportional round pearl tips, or the frame is a heavy sports badge, Western diamond/box, closed trademark circle, or startup hexagon.
Mark forgeableGeometry false only for severe unforgeable geometry defects: stray tiny blobs unrelated to letter counters, jagged hairline wisps, or completely illegible muddled clutter. Natural interior letter counters (inside A, B, D, O, P, Q, R), natural letter apex angles (inside A, V, M, W), and clean 3-way monogram welds keep forgeableGeometry true.
Mark animalFree false only for an illustrated animal, bull head, horns, bullfighter or mascot.
Mark threeDFree false or flatBlackOnWhite false for colour, bevel, gradient, shadow, texture, grid, metallic sheen or photorealism instead of flat solid black ink on white.
Mark logoFree false when the image reads as a sports or esports logo, modern brand logo, solid filled shield, heavy badge, modern crest, metallic emblem or mascot. A thin single-line open heraldic escutcheon contour with ample white space around a welded monogram is acceptable thin forged linework, not a solid shield.
Mark legible false whenever the mark is a corrupted scribble, when any letter suffers amputated or missing limbs (e.g. a broken leg on M, A, V or R), or when a stemless curved letter (C, G, O, Q, S) is sliced vertically by a forced straight rod breaking its continuous curve.
Mark letterDuplicationFree false only when the mark shows the requested capital a second time or draws an invented extra letter inside the piece. An open structural arch and the archetype's own bottom base never duplicate the letter.
Mark finialContradiction true only when a different and forbidden finial replaces the one the client chose: a crown or coronet where a cross was requested, a cross where a crown was requested, or any invented crown or cross above the mark where no finial was requested. An open structural arch and the archetype's own bottom base are never an invented finial. Mark it false for everything else, including every absence.
Mark finialCorrect false only when the chosen finial is simply absent: a plain monogram, a shared-stem mark or an open arch without the requested cross is a soft note and never a contradiction.
Mark muralCrownFree false for a mural or crenellated crown, castle battlements, turrets, a notched or toothed bar, a comb-like rampart or any unrequested closed crown band. Never flag a small open curved three-prong ranch coronet with round balls as a mural crown.
Mark brokenFrameFree false only for a closed deformed shield or a broken, asymmetric frame that the client never requested. A symmetric open forged arch curve, a crescent or an intentional bottom anchor base is never a broken frame.
Mark crownCanonical false when the crown has spiky points, battlements, a king crown, floating spikes or missing spherical pearl tips instead of an open three-prong livestock crown with visible circular forged pearl tips; mark it true when no crown is present.
Mark forgeWelded false whenever the letters sit separately like plain typed serif or sans-serif text side by side with no physical shared stem, belt bar, lower forged bridge, dorsal tangent weld or enclosing forged frame, OR when a crescent/anchor base floats disconnectedly like a detached underline rather than welding seamlessly onto the letter feet.
Mark finialMatches false when the requested finial is simply missing: that is a soft note, never a rejection.
Never reject an image for a missing finial, extra ornament, lettering beyond the requested initials, an open arch, a crescent, an anchor base or an unclear ligature: describe it in reason instead.`;
}

interface PhaseBSingleAudit {
  verdict: PhaseBItemVerdict | null;
  model: string | null;
  failures: string[];
}

async function auditSingleImage(
  png: Buffer,
  index: number,
  apiKey: string,
  models: string[],
  instruction: string,
  expectedInitials: string,
): Promise<PhaseBSingleAudit> {
  const failures: string[] = [];
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      let text = "";
      try {
        const client = new GoogleGenAI({ apiKey });
        const response = await client.models.generateContent({
          model,
          contents: [
            { text: instruction },
            { inlineData: { mimeType: "image/png", data: png.toString("base64") } },
          ],
          config: {
            responseMimeType: "application/json",
            temperature: 0,
            maxOutputTokens: GATE_MAX_OUTPUT_TOKENS,
            abortSignal: AbortSignal.timeout(GATE_TIMEOUT_MS),
            ...thinkingConfigFor(model),
          },
        });
        text = response.text ?? "";
      } catch (error) {
        const willRetry = isRetryableGateError(error) && attempt === 0;
        failures.push(`#${index}@${model}:${gateFailureReason(error)}${willRetry ? " (retry)" : ""}`);
        if (!willRetry) break;
        await pauseGate(gateRetryBackoffMs());
        continue;
      }
      try {
        return { verdict: parsePhaseBAudit(text, index, expectedInitials), model, failures };
      } catch (error) {
        failures.push(`#${index}@${model}:${gateFailureReason(error)}`);
        return { verdict: null, model: null, failures };
      }
    }
  }
  return { verdict: null, model: null, failures };
}

export async function auditRasterBatchPhaseB(input: PhaseBBatchInput): Promise<PhaseBBatchResult | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const models = visionModels();
  if (!apiKey) {
    logGateB(`model=${models[0]} status=skipped`, "missing_api_key");
    return null;
  }
  if (input.images.length === 0) {
    logGateB(`model=${models[0]} status=skipped`, "no_images");
    return null;
  }

  const resized = await Promise.all(
    input.images.map((png) =>
      sharp(png)
        .flatten({ background: "#FFFFFF" })
        .resize({ width: 384, height: 384, fit: "contain", background: "#FFFFFF" })
        .png()
        .toBuffer(),
    ),
  );

  const instruction = phaseBInstruction(input);
  const audits = await mapWithConcurrency(resized, GATE_CONCURRENCY, (png, index) =>
    auditSingleImage(png, index, apiKey, models, instruction, input.initials),
  );
  const verdicts = audits.map((audit, index) => audit.verdict ?? unverifiedVerdict(index));
  const audited = verdicts.filter((verdict) => !verdict.softFlags.includes("not_audited")).length;

  if (audited === 0) {
    const failures = audits.flatMap((audit) => audit.failures);
    logGateB(`model=${models.join("->")} status=failed`, failures.join(" | "));
    return null;
  }

  const aggregate = aggregatePhaseB(verdicts);
  const used = [...new Set(audits.map((audit) => audit.model).filter((model): model is string => Boolean(model)))];
  logGateB(
    `model=${used.join("+")} status=ok passed=${aggregate.passedCount}/${aggregate.total} audited=${audited}/${aggregate.total}${failedGateDetail(verdicts)}`,
  );
  return aggregate;
}
