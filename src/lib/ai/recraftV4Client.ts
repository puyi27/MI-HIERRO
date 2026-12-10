import { GoogleGenAI } from "@google/genai";
import { V3_SCHOOL_META, type ArchetypeV3, type SchoolV3 } from "@/types/forgeV3";
import type { StructuralPrompt } from "@/lib/ai/geminiDirector";

export const RECRAFT_V4_MODEL = "recraftv4_1";
export const GEMINI_IMAGE_MODEL = "gemini-3.1-flash-image";
export const RECRAFT_V4_SIZE = "1024x1024";
export type ForgeImageProvider = "recraft" | "gemini";

const RECRAFT_DEFAULT_BASE_URL = "https://external.api.recraft.ai/v1";
const STAGGER_DELAY_MS = 70;
const RECRAFT_REQUEST_TIMEOUT_MS = 75_000;
const RECRAFT_DOWNLOAD_TIMEOUT_MS = 20_000;

export interface RecraftV4Body {
  model: typeof RECRAFT_V4_MODEL;
  prompt: string;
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
    super(`El motor de imagen respondió ${status}`);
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

export function forgeImageProvider(): ForgeImageProvider {
  return process.env.FORGE_IMAGE_PROVIDER?.trim().toLowerCase() === "gemini" ? "gemini" : "recraft";
}

function recraftBaseUrl(): string {
  return process.env.RECRAFT_API_BASE_URL?.trim().replace(/\/$/, "") || RECRAFT_DEFAULT_BASE_URL;
}

function requireApiKey(): string {
  const apiKey = process.env.RECRAFT_API_KEY?.trim();
  if (!apiKey) throw new RecraftV4Error(0, "RECRAFT_API_KEY no configurada");
  return apiKey;
}

function requireGeminiImageApiKey(): string {
  const apiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY
  )?.trim();
  if (!apiKey) throw new RecraftV4Error(0, "GEMINI_API_KEY no configurada");
  return apiKey;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function buildRecraftV4Body(prompt: string, _styleId?: string | null): RecraftV4Body {
  return {
    model: RECRAFT_V4_MODEL,
    prompt,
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
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(RECRAFT_DOWNLOAD_TIMEOUT_MS) });
  if (!response.ok) return null;
  const buffer = Buffer.from(await response.arrayBuffer());
  return buffer.length > 0 ? buffer : null;
}

async function generateOneWithGemini(prompt: string): Promise<Buffer> {
  const apiKey = requireGeminiImageApiKey();
  const model = process.env.GEMINI_IMAGE_MODEL?.trim() || GEMINI_IMAGE_MODEL;
  const client = new GoogleGenAI({ apiKey });
  let dataBase64 = "";
  try {
    const response = await client.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseModalities: ["IMAGE"],
        imageConfig: { aspectRatio: "1:1" },
        abortSignal: AbortSignal.timeout(RECRAFT_REQUEST_TIMEOUT_MS),
      },
    });
    const parts = response.candidates?.[0]?.content?.parts ?? [];
    for (const part of parts) {
      if (part.inlineData?.data) {
        dataBase64 = part.inlineData.data;
        break;
      }
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : "fallo de imagen Gemini";
    throw new RecraftV4Error(502, detail);
  }
  const png = dataBase64 ? Buffer.from(dataBase64, "base64") : null;
  if (!png || png.length === 0) {
    throw new RecraftV4Error(502, "Gemini Image sin inlineData válido");
  }
  return png;
}

async function generateOne(prompt: string, styleId?: string | null): Promise<Buffer> {
  if (forgeImageProvider() === "gemini") {
    return generateOneWithGemini(prompt);
  }

  const apiKey = requireApiKey();
  let response: Response;
  try {
    response = await fetch(`${recraftBaseUrl()}/images/generations`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(buildRecraftV4Body(prompt, styleId)),
      cache: "no-store",
      signal: AbortSignal.timeout(RECRAFT_REQUEST_TIMEOUT_MS),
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

export async function generateRecraftV4Batch(
  prompts: readonly RecraftPromptInput[],
  styleId?: string | null,
): Promise<RecraftV4Raster[]> {
  if (prompts.length === 0) return [];
  if (prompts.length > 5) throw new RecraftV4Error(0, "máximo cinco propuestas por sesión");

  return Promise.all(
    prompts.map(async (item, index) => {
      if (index > 0) await sleep(index * STAGGER_DELAY_MS);
      return {
        slot: index,
        archetype: item.archetype,
        png: await generateOne(item.prompt, styleId),
      };
    }),
  );
}
