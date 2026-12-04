import path from "node:path";
import fs from "node:fs/promises";
import JSZip from "jszip";
import sharp from "sharp";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it, vi } from "vitest";
import { initialsCombinationSchema, userProfileSchema } from "@/types/forge";
import { buildDeterministicBlueprints } from "@/lib/forge-engine/presets";
import { compileForge } from "@/lib/forge-engine/compiler";
import { buildDeliveryZip } from "@/lib/stripe/zip";
import { buildLaserDxf } from "@/lib/vector/dxfExporter";
import { sanitizeIndustrialSvg } from "@/lib/vector/industrialPipeline";
import { buildTechnicalSheetPdf } from "@/lib/vector/technicalSheetPdf";
import type { DesignRecord } from "@/lib/store/types";

delete process.env.RECRAFT_API_KEY;

const profile = userProfileSchema.parse({
  profile: "ganaderia",
  firstName: "Joaquín",
  lastName1: "García",
  lastName2: "Moreno",
  origin: "Salamanca",
  character: "senorial",
  remate: "cruz-forja",
});

const combination = initialsCombinationSchema.parse({
  id: "dos-JG",
  letters: ["J", "G"],
  label: "JG",
  kind: "dos",
  primary: "J",
  secondary: "G",
});

const blueprint = buildDeterministicBlueprints(profile, combination, "heraldico")[0];
const compiled = compileForge(blueprint, combination);

async function masterPng(): Promise<Buffer> {
  return sharp(
    Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="#FFFFFF"/><path d="M90 70H510V200H360V530H240V200H90Z" fill="#000000"/></svg>',
    ),
  )
    .png()
    .toBuffer();
}

function designWith(master: Buffer): DesignRecord {
  return {
    id: "s2-delivery-test",
    profile: "ganaderia",
    firstName: "Joaquín",
    lastName1: "García",
    lastName2: "Moreno",
    nickname: "",
    origin: "Salamanca",
    character: "senorial",
    remate: "cruz-forja",
    initials: "JG",
    style: "heraldico",
    blueprint,
    svgMaster: compiled.svg,
    rasterPng: master.toString("base64"),
    generationKey: "JG|heraldico|fuego",
    previewKey: null,
    scores: { legibility: 92, balance: 94, forgeability: 90 },
    lore: "Hierro forjado en una sola silueta para la puerta de la finca.",
    createdAt: new Date().toISOString(),
  };
}

describe("exportadores industriales", () => {
  it("genera una ficha técnica PDF válida de una página A4", async () => {
    const pdf = await buildTechnicalSheetPdf({
      forgeabilityIndex: 87,
      initials: "JG",
      style: "heraldico",
      issuedAt: new Date("2026-12-02T00:00:00.000Z"),
    });
    expect(pdf.subarray(0, 5).toString("utf8")).toBe("%PDF-");
    expect(pdf.toString("latin1")).toContain("%%EOF");
    const document = await PDFDocument.load(pdf);
    expect(document.getPageCount()).toBe(1);
    expect(document.getPage(0).getWidth()).toBeCloseTo(595.28, 1);
    expect(document.getPage(0).getHeight()).toBeCloseTo(841.89, 1);
  });

  it("genera un DXF con LWPOLYLINE cerradas e INSUNITS en milímetros", async () => {
    const svg = sanitizeIndustrialSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="M20 20H180V180H20Z"/></svg>',
    );
    const dxf = buildLaserDxf(svg, { sizeMm: 100 });
    expect(dxf).toContain("AC1015");
    expect(dxf).toContain("LWPOLYLINE");
    expect(dxf).toMatch(/INSUNITS\n70\n4/);
    expect(dxf).toMatch(/AcDbPolyline\n90\n\d+\n70\n1/);
    expect(dxf.trim().endsWith("EOF")).toBe(true);

    const vertexCount = Number(/AcDbPolyline\n90\n(\d+)/.exec(dxf)?.[1]);
    expect(vertexCount).toBeGreaterThan(2);
    const coordinates = [...dxf.matchAll(/10\n([\d.]+)\n20\n([\d.]+)/g)];
    expect(coordinates.length).toBe(vertexCount);
    for (const match of coordinates) {
      const x = Number(match[1]);
      const y = Number(match[2]);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(100);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(100);
    }
  });

  it("incluye los cinco artefactos industriales en el ZIP premium", async () => {
    const master = await masterPng();
    const { buffer, filename } = await buildDeliveryZip(designWith(master));
    expect(filename).toContain("premium.zip");

    const archive = await JSZip.loadAsync(buffer);
    const names = Object.keys(archive.files);
    expect(names).toContain("mi-hierro-vector-negro.svg");
    expect(names).toContain("mi-hierro-vector-marfil.svg");
    expect(names).toContain("mi-hierro-4096-transparente.png");
    expect(names).toContain("ficha-tecnica-herrero.pdf");
    expect(names).toContain("mi-hierro-corte-laser.dxf");
    expect(names).toContain("LEEME.txt");

    const black = await archive.file("mi-hierro-vector-negro.svg")?.async("string");
    const ivory = await archive.file("mi-hierro-vector-marfil.svg")?.async("string");
    expect(black).toContain('viewBox="0 0 1000 1000"');
    expect(black).not.toContain("<text");
    expect(ivory).toContain('fill="#F2E9DA"');

    const png = await archive.file("mi-hierro-4096-transparente.png")?.async("nodebuffer");
    const metadata = await sharp(png as Buffer).metadata();
    expect(metadata.width).toBe(4096);
    expect(metadata.height).toBe(4096);
    expect(metadata.density).toBe(300);
    expect(metadata.hasAlpha).toBe(true);

    const pdf = await archive.file("ficha-tecnica-herrero.pdf")?.async("nodebuffer");
    expect((pdf as Buffer).subarray(0, 5).toString("utf8")).toBe("%PDF-");
    await expect(PDFDocument.load(pdf as Buffer)).resolves.toBeTruthy();

    const dxf = await archive.file("mi-hierro-corte-laser.dxf")?.async("string");
    expect(dxf).toContain("LWPOLYLINE");
    expect(dxf).toMatch(/INSUNITS\n70\n4/);
  });

  it("mantiene la verificación HMAC en la ruta de descarga", async () => {
    const route = await fs.readFile(path.join(process.cwd(), "src/app/api/descarga/[token]/route.ts"), "utf8");
    expect(route).toContain("verifyDownloadToken");
    expect(route).toContain("no-store");
  });

  it("ninguna ruta gratuita importa el pipeline vectorial", async () => {
    const files: string[] = [];
    const walk = async (directory: string): Promise<void> => {
      const entries = await fs.readdir(directory, { withFileTypes: true });
      for (const entry of entries) {
        const full = path.join(directory, entry.name);
        if (entry.isDirectory()) await walk(full);
        else if (/\.(ts|tsx)$/.test(entry.name)) files.push(full);
      }
    };
    for (const root of ["src/app/api/forge", "src/app/api/preview", "src/app/api/story", "src/app/api/generate"]) {
      await walk(path.join(process.cwd(), root));
    }
    expect(files.length).toBeGreaterThan(3);

    const forbidden = [
      "industrialPipeline",
      "buildIndustrialDelivery",
      "dxfExporter",
      "technicalSheetPdf",
      "@neplex/vectorizer",
      "from \"svgo\"",
    ];
    for (const file of files) {
      const source = await fs.readFile(file, "utf8");
      for (const token of forbidden) {
        expect(source, `${path.relative(process.cwd(), file)} no debe referenciar ${token}`).not.toContain(token);
      }
    }
    vi.unstubAllGlobals();
  });
});
