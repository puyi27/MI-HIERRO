import { CANON_GLOBAL_RULES } from "@/lib/ai/taurineCanon";
import { RecraftV4Error } from "@/lib/ai/recraftV4Client";
import type { RefinementV3 } from "@/types/forgeV3";

export const RECRAFT_V3_MODEL = "recraftv3";
export const RECRAFT_REFINE_DEFAULT_MODEL = "recraftv4_1";
export const REFINE_STRENGTH_MIN = 0.32;
export const REFINE_STRENGTH_MAX = 0.42;
export const REFINE_NEGATIVE_PROMPT =
  "photorealistic photo, bull head, horned animal, bullfighter, western american lettering, gradient, bevel, drop shadow, texture, engraving, grid, catalogue number, extra letters, mirrored initials, three-dimensional rendering, colour";

const RECRAFT_DEFAULT_BASE_URL = "https://external.api.recraft.ai/v1";

export const REFINE_STRENGTH_BY_ACTION: Record<"THICKER" | "THINNER" | "CLEANER", number> = {
  THICKER: 0.38,
  THINNER: 0.38,
  CLEANER: 0.32,
};

export interface ImageToImageBody {
  model: string;
  prompt: string;
  image: string;
  strength: number;
  zdr: true;
  n: 1;
  response_format: "b64_json";
  image_format: "png";
  controls: {
    colors: Array<{ rgb: [number, number, number] }>;
    background_color: { rgb: [number, number, number] };
  };
  style_id?: string;
  negative_prompt?: string;
}

export interface InpaintBody {
  model: typeof RECRAFT_V3_MODEL;
  prompt: string;
  negative_prompt: string;
  image: string;
  mask: string;
  style_id: string;
  zdr: true;
  n: 1;
  response_format: "b64_json";
  image_format: "png";
}

export interface VariateBody {
  image: string;
  size: "1024x1024";
  zdr: true;
  n: 1;
  response_format: "b64_json";
  image_format: "png";
}

interface RecraftImageEntry {
  b64_json?: string;
  url?: string;
}

interface RecraftImagePayload {
  data?: RecraftImageEntry[];
  image?: RecraftImageEntry;
}

export function refineModel(): string {
  return process.env.RECRAFT_REFINE_MODEL?.trim() || RECRAFT_REFINE_DEFAULT_MODEL;
}

export function isRecraftV3RefineModel(model = refineModel()): boolean {
  return model.trim().toLowerCase() === RECRAFT_V3_MODEL;
}

export function recraftV3StyleId(school: string): string | null {
  const value = process.env[`RECRAFT_STYLE_V3_${school}`]?.trim();
  return value ? value : null;
}

export function clampRefineStrength(value: number): number {
  if (!Number.isFinite(value)) return REFINE_STRENGTH_MIN;
  return Math.min(REFINE_STRENGTH_MAX, Math.max(REFINE_STRENGTH_MIN, value));
}

function imageBase64(png: Buffer): string {
  return png.toString("base64");
}

export function buildImageToImageBody(
  prompt: string,
  image: Buffer,
  strength: number,
  options: { model?: string; v3StyleId?: string | null } = {},
): ImageToImageBody {
  const model = options.model ?? refineModel();
  const body: ImageToImageBody = {
    model,
    prompt,
    image: imageBase64(image),
    strength: clampRefineStrength(strength),
    zdr: true,
    n: 1,
    response_format: "b64_json",
    image_format: "png",
    controls: {
      colors: [{ rgb: [0, 0, 0] }],
      background_color: { rgb: [255, 255, 255] },
    },
  };
  if (isRecraftV3RefineModel(model) && options.v3StyleId) {
    body.style_id = options.v3StyleId;
    body.negative_prompt = REFINE_NEGATIVE_PROMPT;
  }
  return body;
}

export function buildInpaintBody(prompt: string, image: Buffer, mask: Buffer, styleId: string): InpaintBody {
  return {
    model: RECRAFT_V3_MODEL,
    prompt,
    negative_prompt: REFINE_NEGATIVE_PROMPT,
    image: imageBase64(image),
    mask: imageBase64(mask),
    style_id: styleId,
    zdr: true,
    n: 1,
    response_format: "b64_json",
    image_format: "png",
  };
}

export function buildVariateBody(image: Buffer): VariateBody {
  return {
    image: imageBase64(image),
    size: "1024x1024",
    zdr: true,
    n: 1,
    response_format: "b64_json",
    image_format: "png",
  };
}

function pngBlob(buffer: Buffer): Blob {
  return new Blob([new Uint8Array(buffer)], { type: "image/png" });
}

export function buildImageToImageFormData(
  prompt: string,
  image: Buffer,
  strength: number,
  options: { model?: string; v3StyleId?: string | null } = {},
): FormData {
  const model = options.model ?? refineModel();
  const form = new FormData();
  form.append("image", pngBlob(image), "source.png");
  form.append("model", model);
  form.append("prompt", prompt);
  form.append("strength", String(clampRefineStrength(strength)));
  form.append("n", "1");
  form.append("response_format", "b64_json");
  form.append("image_format", "png");
  form.append(
    "controls",
    JSON.stringify({
      colors: [{ rgb: [0, 0, 0] }],
      background_color: { rgb: [255, 255, 255] },
    }),
  );
  if (isRecraftV3RefineModel(model) && options.v3StyleId) {
    form.append("style_id", options.v3StyleId);
    form.append("negative_prompt", REFINE_NEGATIVE_PROMPT);
  }
  return form;
}

export function buildInpaintFormData(prompt: string, image: Buffer, mask: Buffer, styleId: string): FormData {
  const form = new FormData();
  form.append("image", pngBlob(image), "source.png");
  form.append("mask", pngBlob(mask), "mask.png");
  form.append("model", RECRAFT_V3_MODEL);
  form.append("prompt", prompt);
  form.append("negative_prompt", REFINE_NEGATIVE_PROMPT);
  form.append("style_id", styleId);
  form.append("n", "1");
  form.append("response_format", "b64_json");
  form.append("image_format", "png");
  return form;
}

export function buildVariateFormData(image: Buffer): FormData {
  const form = new FormData();
  form.append("image", pngBlob(image), "source.png");
  form.append("size", "1024x1024");
  form.append("n", "1");
  form.append("response_format", "b64_json");
  form.append("image_format", "png");
  return form;
}

const CANON_TAIL = `Flat black ${CANON_GLOBAL_RULES.ink.foreground} on pure white ${CANON_GLOBAL_RULES.ink.background}, solid forged iron strip welded as one piece, open counters, no animals, no three-dimensional shading, no extra lettering.`;

const IMAGE_TO_IMAGE_ACTION_PROMPT: Record<"THICKER" | "THINNER" | "CLEANER", string> = {
  THICKER:
    "Keep the identical silhouette and every counter of this forged monogram, thickening each iron strip by roughly fifteen percent so the bar reads heavier on a cancela.",
  THINNER:
    "Keep the identical silhouette and every counter of this forged monogram, thinning each iron strip by roughly fifteen percent while preserving one welded piece.",
  CLEANER:
    "Preserve the identical geometry of this forged monogram and remove every stray fragment, spur and rough weld, leaving only uniform clean iron strokes.",
};

const INPAINT_ACTION_PROMPT: Record<"ADD_CROWN" | "ADD_CROSS" | "REMOVE_FINIAL", string> = {
  ADD_CROWN:
    "Inside the repainted white region add one simple forged crown finial centred above the initials, same monoline iron weight as the existing strokes, nothing else changes.",
  ADD_CROSS:
    "Inside the repainted white region add one simple forged latin cross finial centred above the initials, same monoline iron weight as the existing strokes, nothing else changes.",
  REMOVE_FINIAL:
    "Inside the repainted white region erase the existing finial completely and leave clean open white space, preserve every other stroke untouched.",
};

export function refinePrompt(action: RefinementV3, initials: string): string {
  if (action === "VARIATE") {
    return `Another structural variant of the same forged branding iron with the exact initials "${initials}" read strictly left-to-right, never mirrored. ${CANON_TAIL}`;
  }
  if (action === "THICKER" || action === "THINNER" || action === "CLEANER") {
    return `${IMAGE_TO_IMAGE_ACTION_PROMPT[action]} Exact initials "${initials}" read strictly left-to-right and never mirrored. ${CANON_TAIL}`;
  }
  return `${INPAINT_ACTION_PROMPT[action]} Exact initials "${initials}" read strictly left-to-right and never mirrored. ${CANON_TAIL}`;
}

function recraftBaseUrl(): string {
  return process.env.RECRAFT_API_BASE_URL?.trim().replace(/\/$/, "") || RECRAFT_DEFAULT_BASE_URL;
}

function requireApiKey(): string {
  const apiKey = process.env.RECRAFT_API_KEY?.trim();
  if (!apiKey) throw new RecraftV4Error(0, "RECRAFT_API_KEY no configurada");
  return apiKey;
}

async function downloadImage(url: string): Promise<Buffer | null> {
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(60_000) });
  if (!response.ok) return null;
  const buffer = Buffer.from(await response.arrayBuffer());
  return buffer.length > 0 ? buffer : null;
}

async function postMultipartImage(path: string, formData: FormData): Promise<Buffer> {
  let response: Response;
  try {
    response = await fetch(`${recraftBaseUrl()}${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${requireApiKey()}`,
      },
      body: formData,
      cache: "no-store",
      signal: AbortSignal.timeout(90_000),
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "fallo de red";
    throw new RecraftV4Error(504, detail);
  }

  if (!response.ok) {
    const detail = (await response.text()).slice(0, 600);
    throw new RecraftV4Error(response.status, detail);
  }

  const payload = (await response.json()) as RecraftImagePayload;
  const entry = payload.data?.[0] ?? payload.image;
  const png = entry?.b64_json
    ? Buffer.from(entry.b64_json, "base64")
    : entry?.url
      ? await downloadImage(entry.url)
      : null;

  if (!png || png.length === 0) {
    throw new RecraftV4Error(response.status, "respuesta sin b64_json ni URL válida");
  }
  return png;
}

export async function refineImageToImage(input: {
  prompt: string;
  image: Buffer;
  action: "THICKER" | "THINNER" | "CLEANER";
  v3StyleId?: string | null;
}): Promise<Buffer> {
  return postMultipartImage(
    "/images/imageToImage",
    buildImageToImageFormData(input.prompt, input.image, REFINE_STRENGTH_BY_ACTION[input.action], {
      v3StyleId: input.v3StyleId,
    }),
  );
}

export async function refineInpaint(input: {
  prompt: string;
  image: Buffer;
  mask: Buffer;
  styleId: string;
}): Promise<Buffer> {
  return postMultipartImage("/images/inpaint", buildInpaintFormData(input.prompt, input.image, input.mask, input.styleId));
}

export async function refineVariate(image: Buffer): Promise<Buffer> {
  return postMultipartImage("/images/variateImage", buildVariateFormData(image));
}
