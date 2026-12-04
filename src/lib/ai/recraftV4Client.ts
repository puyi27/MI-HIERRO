import { V3_SCHOOL_META, type ArchetypeV3, type SchoolV3 } from "@/types/forgeV3";
import type { StructuralPrompt } from "@/lib/ai/geminiDirector";

export const RECRAFT_V4_MODEL = "recraftv4_styles";
export const RECRAFT_V4_SIZE = "1024x1024";
export const RECRAFT_V4_STYLE_MATCH = "precise";

const RECRAFT_DEFAULT_BASE_URL = "https://external.api.recraft.ai/v1";
const WAVE_DELAY_MS = 250;
const FIRST_WAVE_SIZE = 3;

export interface RecraftV4Body {
  model: typeof RECRAFT_V4_MODEL;
  prompt: string;
  style_id: string;
  style_match: typeof RECRAFT_V4_STYLE_MATCH;
  size: typeof RECRAFT_V4_SIZE;
  n: 1;
  response_format: "b64_json";
  image_format: "png";
  controls: {
    colors: Array<{ rgb: [number, number, number] }>;
    background_color: { rgb: [number, number, number] };
  };
}

export interface RecraftV4Raster {
  slot: number;
  archetype: StructuralPrompt["archetype"];
  png: Buffer;
}

export interface RecraftPromptInput {
  archetype: ArchetypeV3;
  prompt: string;
}

export class RecraftV4Error extends Error {
  readonly status: number;
  readonly detail: string;

  constructor(status: number, detail: string) {
    super(`Recraft V4 respondió ${status}`);
    this.name = "RecraftV4Error";
    this.status = status;
    this.detail = detail;
  }
}

interface RecraftImageEntry {
  b64_json?: string;
  url?: string;
}

interface RecraftImagePayload {
  data?: RecraftImageEntry[];
  image?: RecraftImageEntry;
}

function recraftBaseUrl(): string {
  return process.env.RECRAFT_API_BASE_URL?.trim().replace(/\/$/, "") || RECRAFT_DEFAULT_BASE_URL;
}

function requireApiKey(): string {
  const apiKey = process.env.RECRAFT_API_KEY?.trim();
  if (!apiKey) throw new RecraftV4Error(0, "RECRAFT_API_KEY no configurada");
  return apiKey;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function buildRecraftV4Body(prompt: string, styleId: string): RecraftV4Body {
  return {
    model: RECRAFT_V4_MODEL,
    prompt,
    style_id: styleId,
    style_match: RECRAFT_V4_STYLE_MATCH,
    size: RECRAFT_V4_SIZE,
    n: 1,
    response_format: "b64_json",
    image_format: "png",
    controls: {
      colors: [{ rgb: [0, 0, 0] }],
      background_color: { rgb: [255, 255, 255] },
    },
  };
}

export function recraftV4StyleId(school: SchoolV3): string | null {
  const value = process.env[V3_SCHOOL_META[school].styleEnv]?.trim();
  if (value) return value;
  const alias = process.env[`RECRAFT_STYLE_${school}`]?.trim();
  return alias ? alias : null;
}

async function downloadImage(url: string): Promise<Buffer | null> {
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(60_000) });
  if (!response.ok) return null;
  const buffer = Buffer.from(await response.arrayBuffer());
  return buffer.length > 0 ? buffer : null;
}

async function generateOne(prompt: string, styleId: string): Promise<Buffer> {
  const response = await fetch(`${recraftBaseUrl()}/images/generations`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${requireApiKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(buildRecraftV4Body(prompt, styleId)),
    cache: "no-store",
    signal: AbortSignal.timeout(90_000),
  });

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

export async function generateRecraftV4Batch(
  prompts: readonly RecraftPromptInput[],
  styleId: string,
): Promise<RecraftV4Raster[]> {
  if (prompts.length === 0) return [];
  if (prompts.length > 5) throw new RecraftV4Error(0, "máximo cinco propuestas por sesión");

  const firstWave = prompts.slice(0, FIRST_WAVE_SIZE);
  const secondWave = prompts.slice(FIRST_WAVE_SIZE);

  const firstResults = await Promise.all(
    firstWave.map(async (item, index) => ({
      slot: index,
      archetype: item.archetype,
      png: await generateOne(item.prompt, styleId),
    })),
  );

  if (secondWave.length === 0) return firstResults;
  await sleep(WAVE_DELAY_MS);

  const secondResults = await Promise.all(
    secondWave.map(async (item, index) => ({
      slot: FIRST_WAVE_SIZE + index,
      archetype: item.archetype,
      png: await generateOne(item.prompt, styleId),
    })),
  );

  return [...firstResults, ...secondResults];
}
