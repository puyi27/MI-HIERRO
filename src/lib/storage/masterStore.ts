import { createHash, createHmac } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { isServerlessRuntime } from "@/lib/runtime";

const DEFAULT_LOCAL_DIR = path.join(process.cwd(), ".data", "masters");
const KEY_ROOT = "masters";
const S3_SERVICE = "s3";
const S3_ALGORITHM = "AWS4-HMAC-SHA256";
const REQUEST_TIMEOUT_MS = 15_000;

export type MasterStoreDriver = "s3" | "local" | "unavailable";

export class MasterStoreError extends Error {
  readonly detail: string;

  constructor(detail: string) {
    super("No se ha podido operar sobre el raster maestro");
    this.name = "MasterStoreError";
    this.detail = detail;
  }
}

export class MasterStoreUnavailableError extends MasterStoreError {
  constructor(detail: string) {
    super(detail);
    this.name = "MasterStoreUnavailableError";
  }
}

interface S3Config {
  endpoint: string;
  bucket: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
}

function s3Config(): S3Config | null {
  const endpoint = process.env.MASTER_STORE_ENDPOINT?.trim();
  const bucket = process.env.MASTER_STORE_BUCKET?.trim();
  const accessKeyId = process.env.MASTER_STORE_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.MASTER_STORE_SECRET_ACCESS_KEY?.trim();
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) return null;
  return {
    endpoint: endpoint.replace(/\/+$/, ""),
    bucket,
    region: process.env.MASTER_STORE_REGION?.trim() || "auto",
    accessKeyId,
    secretAccessKey,
  };
}

function localDirectory(): string {
  return process.env.MASTER_STORE_LOCAL_DIR?.trim() || DEFAULT_LOCAL_DIR;
}

export function masterStoreAvailability(): MasterStoreDriver {
  if (s3Config()) return "s3";
  return isServerlessRuntime() ? "unavailable" : "local";
}

export function canPersistMaster(): boolean {
  return masterStoreAvailability() !== "unavailable";
}

function sanitizeSegment(segment: string): string {
  return segment.replace(/[^a-zA-Z0-9._-]/g, "_");
}

function masterKey(keyOrId: string): string {
  const segments = keyOrId
    .trim()
    .replace(/\\/g, "/")
    .split("/")
    .filter((segment) => segment.length > 0 && segment !== "." && segment !== "..")
    .map(sanitizeSegment)
    .filter(Boolean);
  const joined = segments.join("/");
  if (!joined) throw new MasterStoreError("clave vacía");
  const rooted = joined.startsWith(`${KEY_ROOT}/`) ? joined : `${KEY_ROOT}/${joined}`;
  return rooted.endsWith(".png") ? rooted : `${rooted}.png`;
}

function sha256Hex(payload: Buffer | string): string {
  return createHash("sha256").update(payload).digest("hex");
}

function hmac(key: Buffer | string, payload: string): Buffer {
  return createHmac("sha256", key).update(payload).digest();
}

function encodedS3Path(config: S3Config, key: string): string {
  const encodedKey = key.split("/").map((segment) => encodeURIComponent(segment)).join("/");
  return `/${encodeURIComponent(config.bucket)}/${encodedKey}`;
}

function s3Authorization(
  config: S3Config,
  method: "GET" | "PUT",
  canonicalPath: string,
  payloadHash: string,
  amzDate: string,
  dateStamp: string,
): string {
  const canonicalHeaders = `host:${new URL(config.endpoint).host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = "host;x-amz-content-sha256;x-amz-date";
  const canonicalRequest = `${method}\n${canonicalPath}\n\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;
  const scope = `${dateStamp}/${config.region}/${S3_SERVICE}/aws4_request`;
  const stringToSign = `${S3_ALGORITHM}\n${amzDate}\n${scope}\n${sha256Hex(canonicalRequest)}`;
  const dateKey = hmac(`AWS4${config.secretAccessKey}`, dateStamp);
  const regionKey = hmac(dateKey, config.region);
  const serviceKey = hmac(regionKey, S3_SERVICE);
  const signingKey = hmac(serviceKey, "aws4_request");
  const signature = createHmac("sha256", signingKey).update(stringToSign).digest("hex");
  return `${S3_ALGORITHM} Credential=${config.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
}

async function s3Request(config: S3Config, method: "GET" | "PUT", key: string, body: Buffer | null): Promise<Buffer | null> {
  const canonicalPath = encodedS3Path(config, key);
  const payloadHash = sha256Hex(body ?? "");
  const now = new Date();
  const amzDate = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const dateStamp = amzDate.slice(0, 8);
  const headers: Record<string, string> = {
    Authorization: s3Authorization(config, method, canonicalPath, payloadHash, amzDate, dateStamp),
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
  };
  if (body) headers["Content-Type"] = "image/png";

  const response = await fetch(`${config.endpoint}${canonicalPath}`, {
    method,
    headers,
    body: body ? new Uint8Array(body) : undefined,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  }).catch((error: unknown) => {
    throw new MasterStoreError(error instanceof Error ? error.message : "fallo de red");
  });

  if (response.status === 404) return null;
  if (!response.ok) throw new MasterStoreError(`respuesta ${response.status}`);
  return method === "GET" ? Buffer.from(await response.arrayBuffer()) : null;
}

function localPath(key: string): string {
  return path.join(localDirectory(), ...key.split("/"));
}

export async function saveMasterPng(renderId: string, png: Buffer): Promise<string> {
  if (png.length === 0) throw new MasterStoreError("PNG vacío");
  const key = masterKey(renderId);
  const config = s3Config();
  if (config) {
    await s3Request(config, "PUT", key, png);
    return key;
  }
  if (isServerlessRuntime()) {
    throw new MasterStoreUnavailableError("sin MASTER_STORE_ENDPOINT/BUCKET/credenciales en serverless");
  }
  const file = localPath(key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, png);
  return key;
}

export async function readMasterPng(renderIdOrKey: string): Promise<Buffer | null> {
  const key = masterKey(renderIdOrKey);
  const config = s3Config();
  if (config) return s3Request(config, "GET", key, null);
  if (isServerlessRuntime()) {
    throw new MasterStoreUnavailableError("sin MASTER_STORE_ENDPOINT/BUCKET/credenciales en serverless");
  }
  try {
    return await readFile(localPath(key));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw new MasterStoreError(error instanceof Error ? error.message : "lectura local fallida");
  }
}
