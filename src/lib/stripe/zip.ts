import JSZip from "jszip";
import { rasterBackedSvg, vectorizeRecraftImage } from "@/lib/ai/recraft";
import { renderHighResolutionPng } from "@/lib/forge-engine/raster";
import { renderAvatar, renderStoryCard } from "@/lib/forge-engine/story";
import { readMasterPng } from "@/lib/storage/masterStore";
import { buildIndustrialDelivery, type IndustrialDelivery } from "@/lib/vector/industrialPipeline";
import type { DesignRecord } from "@/lib/store/types";

export function designSlug(design: DesignRecord): string {
  const base = [design.firstName, design.lastName1, design.lastName2]
    .filter(Boolean)
    .join("-")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "mi-hierro";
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

export async function buildDeliveryZip(design: DesignRecord): Promise<{ filename: string; buffer: Buffer }> {
  const slug = designSlug(design);
  const zip = new JSZip();

  const png = await renderHighResolutionPng(design.svgMaster, 2400);
  const avatar = await renderAvatar(design, "hierro");
  const story = await renderStoryCard(design, "hierro");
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
