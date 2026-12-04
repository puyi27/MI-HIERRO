import path from "node:path";
import fs from "node:fs/promises";
import sharp from "sharp";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const localDir = path.join(process.cwd(), ".data", `test-master-store-${process.pid}`);
const S3_KEYS = [
  "MASTER_STORE_ENDPOINT",
  "MASTER_STORE_BUCKET",
  "MASTER_STORE_REGION",
  "MASTER_STORE_ACCESS_KEY_ID",
  "MASTER_STORE_SECRET_ACCESS_KEY",
];

for (const key of S3_KEYS) delete process.env[key];
delete process.env.VERCEL;
process.env.MASTER_STORE_LOCAL_DIR = localDir;

const {
  MasterStoreUnavailableError,
  canPersistMaster,
  masterStoreAvailability,
  readMasterPng,
  saveMasterPng,
} = await import("@/lib/storage/masterStore");

let png: Buffer;

beforeEach(async () => {
  for (const key of S3_KEYS) delete process.env[key];
  delete process.env.VERCEL;
  process.env.MASTER_STORE_LOCAL_DIR = localDir;
  vi.unstubAllGlobals();
  if (!png) {
    png = await sharp({
      create: { width: 32, height: 32, channels: 3, background: "#FFFFFF" },
    })
      .png()
      .toBuffer();
  }
});

afterAll(async () => {
  vi.unstubAllGlobals();
  await fs.rm(localDir, { recursive: true, force: true });
});

describe("persistencia privada del raster maestro", () => {
  it("guarda y recupera el PNG en el fallback local con clave normalizada", async () => {
    expect(masterStoreAvailability()).toBe("local");
    expect(canPersistMaster()).toBe(true);

    const key = await saveMasterPng("job-123-r0", png);
    expect(key).toBe("masters/job-123-r0.png");

    const stored = await readMasterPng(key);
    expect(stored?.equals(png)).toBe(true);
    expect((await readMasterPng("job-123-r0"))?.equals(png)).toBe(true);
  });

  it("neutraliza rutas con traversal y devuelve null si no existe", async () => {
    const key = await saveMasterPng("../../evil/../render", png);
    expect(key.startsWith("masters/")).toBe(true);
    expect(key.includes("..")).toBe(false);
    expect(await readMasterPng("no-existe-999")).toBeNull();
  });

  it("rechaza un buffer vacío", async () => {
    await expect(saveMasterPng("job-vacio", Buffer.alloc(0))).rejects.toThrow("raster maestro");
  });

  it("usa el driver S3 compatible con firma SigV4 cuando hay variables de entorno", async () => {
    process.env.MASTER_STORE_ENDPOINT = "https://r2.example.com";
    process.env.MASTER_STORE_BUCKET = "mi-hierro-masters";
    process.env.MASTER_STORE_REGION = "auto";
    process.env.MASTER_STORE_ACCESS_KEY_ID = "AKIAEXAMPLE";
    process.env.MASTER_STORE_SECRET_ACCESS_KEY = "secret-example";

    const calls: Array<{ url: string; init: RequestInit }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        calls.push({ url: String(input), init: init ?? {} });
        if (init?.method === "PUT") return new Response(null, { status: 200 });
        return new Response(new Uint8Array(png), { status: 200 });
      }),
    );

    expect(masterStoreAvailability()).toBe("s3");
    const key = await saveMasterPng("job-s3-r1", png);
    expect(key).toBe("masters/job-s3-r1.png");

    const put = calls[0];
    expect(put.url).toBe("https://r2.example.com/mi-hierro-masters/masters/job-s3-r1.png");
    expect(put.init.method).toBe("PUT");
    const headers = new Headers(put.init.headers);
    expect(headers.get("authorization")).toContain("AWS4-HMAC-SHA256 Credential=AKIAEXAMPLE/");
    expect(headers.get("authorization")).toContain("/auto/s3/aws4_request");
    expect(headers.get("x-amz-content-sha256")).toMatch(/^[a-f0-9]{64}$/);

    const read = await readMasterPng(key);
    expect(read?.equals(png)).toBe(true);
    expect(calls[1].init.method).toBe("GET");
  });

  it("declara el almacén no disponible en serverless sin S3", async () => {
    process.env.VERCEL = "1";
    expect(masterStoreAvailability()).toBe("unavailable");
    expect(canPersistMaster()).toBe(false);
    await expect(saveMasterPng("job-serverless", png)).rejects.toBeInstanceOf(MasterStoreUnavailableError);
    await expect(readMasterPng("job-serverless")).rejects.toBeInstanceOf(MasterStoreUnavailableError);
  });
});
