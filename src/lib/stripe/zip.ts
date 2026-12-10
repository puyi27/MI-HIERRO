import JSZip from "jszip";
import sharp from "sharp";
import { rasterBackedSvg, vectorizeRecraftImage } from "@/lib/ai/recraft";
import { renderHighResolutionPng } from "@/lib/forge-engine/raster";
import { renderAvatar, renderStoryCard as renderLegacyStoryCard } from "@/lib/forge-engine/story";
import { parseStoryMaterialQuery } from "@/lib/forge/materialScenes";
import { renderStoryCard as renderV3StoryCard } from "@/lib/forge/storyCard";
import { readMasterPng } from "@/lib/storage/masterStore";
import { getCommercialSku, type CommercialSku } from "@/lib/stripe/catalog";
import { buildIndustrialDelivery, type IndustrialDelivery } from "@/lib/vector/industrialPipeline";
import type { DesignRecord } from "@/lib/store/types";

export interface V3ZipBatchRender {
  slot: number;
  renderId: string;
  archetype: string;
  png: Buffer;
}

export interface V3ZipInput {
  sku: CommercialSku;
  renderId: string;
  forgeSessionId: string;
  initials: string;
  school: string;
  forgeabilityIndex?: number | null;
  masterPng: Buffer;
  batchRenders?: V3ZipBatchRender[];
}

function cleanSlug(value: string, fallback = "mi-hierro"): string {
  const cleaned = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || fallback;
}

export function designSlug(design: DesignRecord): string {
  const base = [design.firstName, design.lastName1, design.lastName2].filter(Boolean).join("-");
  return cleanSlug(base);
}

async function deliverySvg(design: DesignRecord): Promise<string> {
  if (!design.rasterPng) return design.svgMaster;
  try {
    return await vectorizeRecraftImage(Buffer.from(design.rasterPng, "base64"));
  } catch {
    return rasterBackedSvg(design.rasterPng);
  }
}

async function masterRaster(design: DesignRecord): Promise<Buffer> {
  if (design.rasterPng) return Buffer.from(design.rasterPng, "base64");
  const stored = await readMasterPng(design.id).catch(() => null);
  if (stored) return stored;
  return renderHighResolutionPng(design.svgMaster, 1024);
}

async function industrialDelivery(design: DesignRecord): Promise<IndustrialDelivery | null> {
  const master = await masterRaster(design);
  return buildIndustrialDelivery(master, {
    forgeabilityIndex: design.scores.forgeability,
    initials: design.initials,
    style: design.style,
  }).catch(() => null);
}

async function renderTransparentSvgPng(svgMarkup: string, size = 4096): Promise<Buffer> {
  return sharp(Buffer.from(svgMarkup), { density: 300 })
    .resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .withMetadata({ density: 300 })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

async function renderEditorialPlate(pngBuffer: Buffer, canvasSize: number): Promise<Buffer> {
  const artSize = Math.round(canvasSize * 0.64);
  const preparedArt = await sharp(pngBuffer)
    .resize(artSize, artSize, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  const inset = Math.round(canvasSize * 0.045);
  const borderWidth = Math.max(2, Math.round(canvasSize * 0.002));
  const innerSize = canvasSize - inset * 2;
  const topLeft = inset;
  const bottomRight = canvasSize - inset - borderWidth;

  const hBar = await sharp({
    create: { width: innerSize, height: borderWidth, channels: 4, background: { r: 200, g: 155, b: 99, alpha: 0.65 } },
  })
    .png()
    .toBuffer();
  const vBar = await sharp({
    create: { width: borderWidth, height: innerSize, channels: 4, background: { r: 200, g: 155, b: 99, alpha: 0.65 } },
  })
    .png()
    .toBuffer();

  return sharp({
    create: {
      width: canvasSize,
      height: canvasSize,
      channels: 4,
      background: { r: 246, g: 241, b: 231, alpha: 1 },
    },
  })
    .composite([
      { input: hBar, top: topLeft, left: topLeft },
      { input: hBar, top: bottomRight, left: topLeft },
      { input: vBar, top: topLeft, left: topLeft },
      { input: vBar, top: topLeft, left: bottomRight },
      { input: preparedArt, gravity: "center" },
    ])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

export async function buildDeliveryZip(design: DesignRecord): Promise<{ filename: string; buffer: Buffer }> {
  const slug = designSlug(design);
  const zip = new JSZip();

  const png = await renderHighResolutionPng(design.svgMaster, 2400);
  const avatar = await renderAvatar(design, "hierro");
  const story = await renderLegacyStoryCard(design, "hierro");
  const industrial = await industrialDelivery(design);
  const mainSvg = industrial?.blackSvg ?? (await deliverySvg(design));

  zip.file(`${slug}-mi-hierro.svg`, mainSvg);
  zip.file(`${slug}-mi-hierro-2400.png`, png);
  zip.file(`${slug}-avatar-1080.png`, avatar);
  zip.file(`${slug}-story-1080x1920.png`, story);

  if (industrial) {
    zip.file("mi-hierro-vector-negro.svg", industrial.blackSvg);
    zip.file("mi-hierro-vector-marfil.svg", industrial.ivorySvg);
    zip.file("mi-hierro-4096-transparente.png", industrial.png4096);
    zip.file("ficha-tecnica-herrero.pdf", industrial.pdf);
    zip.file("mi-hierro-corte-laser.dxf", industrial.dxf);
  }

  zip.file(
    "LEEME.txt",
    [
      "MI HIERRO · PACK DIGITAL PREMIUM",
      "",
      `Diseño: ${[design.firstName, design.lastName1, design.lastName2].filter(Boolean).join(" ")}`,
      `Iniciales: ${design.initials}`,
      `Estilo: ${design.style}`,
      "",
      "Contenido:",
      "- SVG forjable con trazos convertidos a curvas, sin etiquetas de texto.",
      "- PNG transparente a 2400 px.",
      "- Avatar 1080x1080 para redes.",
      "- Story 9:16 1080x1920 con la firma MI HIERRO.",
      "- mi-hierro-vector-negro.svg: vector industrial cerrado y saneado.",
      "- mi-hierro-vector-marfil.svg: variante marfil #F2E9DA.",
      "- mi-hierro-4096-transparente.png: PNG 4096x4096 a 300 DPI sin fondo.",
      "- ficha-tecnica-herrero.pdf: cotas de 100/60/14 mm e índice de forjabilidad.",
      "- mi-hierro-corte-laser.dxf: polilíneas cerradas en milímetros para taller.",
      "",
      "MI HIERRO propone y orienta; no certifica disponibilidad ante RUCTL, OEPM, EUIPO ni OMPI.",
      "Referencia normativa: RD 787/2023. Antes de fabricar o usar el hierro, solicita una revisión profesional.",
      "",
      `Generado el ${new Date().toISOString().slice(0, 10)}.`,
    ].join("\n"),
  );

  const buffer = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  return { filename: `${slug}-mi-hierro-premium.zip`, buffer };
}

export async function buildV3DeliveryZip(input: V3ZipInput): Promise<{ filename: string; buffer: Buffer }> {
  const spec = getCommercialSku(input.sku);
  const zip = new JSZip();
  const slug = cleanSlug(input.initials, "mi-hierro");

  const industrial = await buildIndustrialDelivery(input.masterPng, {
    forgeabilityIndex: input.forgeabilityIndex ?? null,
    initials: input.initials,
    style: input.school,
  });

  const pngWhite = await renderTransparentSvgPng(industrial.ivorySvg, 4096);
  const editorialPlate = await renderEditorialPlate(industrial.png4096, 1600);

  zip.file("mi-hierro-vector-negro.svg", industrial.blackSvg);
  zip.file("mi-hierro-vector-blanco.svg", industrial.ivorySvg);
  zip.file("mi-hierro-hd-negro-transparente.png", industrial.png4096);
  zip.file("mi-hierro-hd-blanco-transparente.png", pngWhite);
  zip.file("lamina-editorial-sin-marca.png", editorialPlate);

  if (spec.includesDxf) {
    zip.file("mi-hierro-corte-laser.dxf", industrial.dxf);
  }
  if (spec.includesTechnicalPdf) {
    zip.file("ficha-tecnica-herrero.pdf", industrial.pdf);
  }

  if (spec.includesFullBatch) {
    const framingPlate = await renderEditorialPlate(industrial.png4096, 2400);
    zip.file("lamina-enmarcar-hd.png", framingPlate);

    const extraRenders = (input.batchRenders ?? []).filter((item) => item.renderId !== input.renderId);
    for (const item of extraRenders) {
      const batchDelivery = await buildIndustrialDelivery(item.png, {
        forgeabilityIndex: input.forgeabilityIndex ?? null,
        initials: input.initials,
        style: input.school,
      });
      const prefix = `lote-completo/arquetipo-${String(item.slot + 1).padStart(2, "0")}-${cleanSlug(item.archetype, "diseno")}`;
      zip.file(`${prefix}.svg`, batchDelivery.blackSvg);
      zip.file(`${prefix}-hd.png`, batchDelivery.png4096);
    }
  }

  if (spec.includesMaterialRenders) {
    const materialQueries = [
      { name: "forja", query: "material=forja" },
      { name: "cuero", query: "material=cuero" },
      { name: "lamina", query: "material=lamina&foil=oro" },
    ];
    for (const mat of materialQueries) {
      const card = await renderV3StoryCard(
        input.masterPng,
        parseStoryMaterialQuery(new URLSearchParams(mat.query)),
      );
      zip.file(`acabados-hd/${mat.name}.png`, card);
    }
  }

  zip.file(
    "LEEME.txt",
    [
      `MI HIERRO V3 · ${spec.name.toUpperCase()}`,
      "",
      `Iniciales: ${input.initials}`,
      `Escuela: ${input.school}`,
      `Sesión: ${input.forgeSessionId}`,
      "",
      "Contenido incluido:",
      ...spec.deliverables.map((line) => `- ${line}`),
      "",
      "MI HIERRO propone y orienta; no certifica disponibilidad ante RUCTL, OEPM, EUIPO ni OMPI.",
      "Referencia normativa: RD 787/2023. Antes de fabricar o usar el hierro, solicita una revisión profesional.",
      "",
      `Generado el ${new Date().toISOString().slice(0, 10)}.`,
    ].join("\n"),
  );

  const buffer = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  return { filename: `${slug}-${cleanSlug(input.sku)}.zip`, buffer };
}
