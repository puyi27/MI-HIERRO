import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 48;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

const COTAS = [
  { label: "Herradero", measure: "100 mm" },
  { label: "Cuero", measure: "60 mm" },
  { label: "Sello", measure: "14 mm" },
] as const;

export interface TechnicalSheetInput {
  forgeabilityIndex?: number | null;
  initials?: string | null;
  style?: string | null;
  issuedAt?: Date;
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  let current = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function buildTechnicalSheetPdf(input: TechnicalSheetInput = {}): Promise<Buffer> {
  const issuedAt = input.issuedAt ?? new Date();
  const document = await PDFDocument.create();
  document.setTitle("Ficha tecnica del herrero - MI HIERRO");
  document.setAuthor("MI HIERRO");
  document.setSubject("Cotas de forja, corte laser e indice de forjabilidad");
  document.setCreator("MI HIERRO V3");

  const page = document.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  const regular = await document.embedFont(StandardFonts.Helvetica);
  const bold = await document.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.047, 0.043, 0.039);
  const graphite = rgb(0.38, 0.36, 0.33);
  const bronze = rgb(0.784, 0.608, 0.388);
  const hairline = rgb(0.75, 0.72, 0.67);

  page.drawText("MI HIERRO", {
    x: MARGIN,
    y: PAGE_HEIGHT - MARGIN,
    size: 10,
    font: bold,
    color: bronze,
  });
  page.drawText("Ficha técnica del herrero", {
    x: MARGIN,
    y: PAGE_HEIGHT - MARGIN - 34,
    size: 23,
    font: bold,
    color: ink,
  });
  page.drawText("Cotas de forja y corte láser · Documento de taller", {
    x: MARGIN,
    y: PAGE_HEIGHT - MARGIN - 52,
    size: 9.5,
    font: regular,
    color: graphite,
  });

  const meta = [
    `Iniciales: ${input.initials?.trim() || "sin asignar"}`,
    `Escuela: ${input.style?.trim() || "sin asignar"}`,
    `Fecha: ${issuedAt.toISOString().slice(0, 10)}`,
  ].join("   ·   ");
  page.drawText(meta, { x: MARGIN, y: PAGE_HEIGHT - MARGIN - 70, size: 9, font: regular, color: graphite });

  page.drawLine({
    start: { x: MARGIN, y: PAGE_HEIGHT - MARGIN - 86 },
    end: { x: PAGE_WIDTH - MARGIN, y: PAGE_HEIGHT - MARGIN - 86 },
    thickness: 0.8,
    color: hairline,
  });

  const sectionTitle = (title: string, top: number): number => {
    page.drawRectangle({ x: MARGIN, y: top - 12, width: 2.4, height: 13, color: bronze });
    page.drawText(title, {
      x: MARGIN + 12,
      y: top - 11,
      size: 10,
      font: bold,
      color: ink,
    });
    return top - 36;
  };

  let cursor = sectionTitle("COTAS DE REFERENCIA", PAGE_HEIGHT - MARGIN - 118);
  COTAS.forEach((cota, index) => {
    const rowY = cursor - index * 26;
    page.drawText(cota.label, { x: MARGIN, y: rowY, size: 12, font: regular, color: ink });
    page.drawText(cota.measure, {
      x: PAGE_WIDTH - MARGIN - bold.widthOfTextAtSize(cota.measure, 12),
      y: rowY,
      size: 12,
      font: bold,
      color: ink,
    });
    page.drawLine({
      start: { x: MARGIN + 120, y: rowY - 6 },
      end: { x: PAGE_WIDTH - MARGIN, y: rowY - 6 },
      thickness: 0.4,
      color: hairline,
    });
  });
  cursor -= COTAS.length * 26 + 4;
  wrapText(
    "Medidas nominales en milímetros. Ajusta el margen de forja y el espesor del material según el soporte, el tipo de hierro y la técnica de corte.",
    regular,
    8.5,
    CONTENT_WIDTH,
  ).forEach((line, index) => {
    page.drawText(line, { x: MARGIN, y: cursor - index * 12, size: 8.5, font: regular, color: graphite });
  });
  cursor -= 54;

  cursor = sectionTitle("ÍNDICE DE FORJABILIDAD", cursor);
  const hasIndex = typeof input.forgeabilityIndex === "number" && Number.isFinite(input.forgeabilityIndex);
  const score = hasIndex ? Math.max(0, Math.min(100, Math.round(input.forgeabilityIndex as number))) : 0;
  page.drawText(hasIndex ? `${score}` : "Pendiente", {
    x: MARGIN,
    y: cursor - 18,
    size: 28,
    font: bold,
    color: ink,
  });
  if (hasIndex) {
    page.drawText("/ 100", { x: MARGIN + bold.widthOfTextAtSize(`${score}`, 28) + 6, y: cursor - 18, size: 10, font: regular, color: graphite });
  }
  const barWidth = 236;
  const barY = cursor - 34;
  page.drawRectangle({
    x: PAGE_WIDTH - MARGIN - barWidth,
    y: barY,
    width: barWidth,
    height: 9,
    borderColor: hairline,
    borderWidth: 0.8,
    color: rgb(1, 1, 1),
  });
  if (hasIndex && score > 0) {
    page.drawRectangle({
      x: PAGE_WIDTH - MARGIN - barWidth,
      y: barY,
      width: (barWidth * score) / 100,
      height: 9,
      color: bronze,
    });
  }
  page.drawText(
    hasIndex
      ? "Lectura orientativa de legibilidad, equilibrio y viabilidad de forja."
      : "La auditoría de la fragua no ha emitido índice para este diseño.",
    { x: MARGIN, y: cursor - 54, size: 8.5, font: regular, color: graphite },
  );
  cursor -= 84;

  cursor = sectionTitle("VALIDACIÓN Y MARCO LEGAL", cursor);
  const warning = wrapText(
    "Valida siempre este diseño con un herrero antes de cortar, forjar o encargar el hierro. Las cotas son orientativas y pueden variar según el taller. Este documento no acredita identificación oficial ganadera conforme al RD 787/2023 ni constituye registro de marca ante RUCTL, OEPM, EUIPO u OMPI.",
    regular,
    9.5,
    CONTENT_WIDTH,
  );
  warning.forEach((line, index) => {
    page.drawText(line, { x: MARGIN, y: cursor - index * 15, size: 9.5, font: regular, color: ink });
  });

  page.drawLine({
    start: { x: MARGIN, y: 104 },
    end: { x: PAGE_WIDTH - MARGIN, y: 104 },
    thickness: 0.6,
    color: hairline,
  });
  page.drawText("MI HIERRO · Diseño gráfico y orientación técnica, no certificación registral.", {
    x: MARGIN,
    y: 86,
    size: 7.5,
    font: regular,
    color: graphite,
  });
  page.drawText("Referencia normativa: RD 787/2023 · Documento generado para uso del taller.", {
    x: MARGIN,
    y: 74,
    size: 7.5,
    font: regular,
    color: graphite,
  });
  page.drawText(`Expedido el ${issuedAt.toISOString().slice(0, 10)}`, {
    x: PAGE_WIDTH - MARGIN - regular.widthOfTextAtSize(`Expedido el ${issuedAt.toISOString().slice(0, 10)}`, 7.5),
    y: 74,
    size: 7.5,
    font: regular,
    color: graphite,
  });

  return Buffer.from(await document.save());
}
