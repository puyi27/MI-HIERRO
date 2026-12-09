import { loadFont } from "@/lib/forge-engine/fonts";
import type { FontFamilyKey } from "@/types/forge";

export interface TextPathResult {
  pathData: string;
  width: number;
  height: number;
}

export interface TextGlyphPathsResult extends TextPathResult {
  glyphPaths: string[];
}

interface TextPathOptions {
  tracking?: number;
  size?: number;
}

function fmtCoord(value: number): string {
  return Number.isFinite(value) ? Number(value.toFixed(2)).toString() : "0";
}

function serializeScaledGlyph(
  commands: Array<{ type: string; x?: number; y?: number; x1?: number; y1?: number; x2?: number; y2?: number }>,
  offsetX: number,
  scale: number,
): string {
  let out = "";
  for (const cmd of commands) {
    switch (cmd.type) {
      case "M":
      case "L":
        out += `${cmd.type}${fmtCoord(offsetX + (cmd.x ?? 0) * scale)} ${fmtCoord((cmd.y ?? 0) * scale)}`;
        break;
      case "Q":
        out += `Q${fmtCoord(offsetX + (cmd.x1 ?? 0) * scale)} ${fmtCoord((cmd.y1 ?? 0) * scale)} ${fmtCoord(offsetX + (cmd.x ?? 0) * scale)} ${fmtCoord((cmd.y ?? 0) * scale)}`;
        break;
      case "C":
        out += `C${fmtCoord(offsetX + (cmd.x1 ?? 0) * scale)} ${fmtCoord((cmd.y1 ?? 0) * scale)} ${fmtCoord(offsetX + (cmd.x2 ?? 0) * scale)} ${fmtCoord((cmd.y2 ?? 0) * scale)} ${fmtCoord(offsetX + (cmd.x ?? 0) * scale)} ${fmtCoord((cmd.y ?? 0) * scale)}`;
        break;
      case "Z":
        out += "Z";
        break;
      default:
        break;
    }
  }
  return out;
}

export function textToGlyphPaths(
  text: string,
  family: FontFamilyKey,
  options: TextPathOptions = {},
): TextGlyphPathsResult {
  const font = loadFont(family);
  const size = options.size ?? 200;
  const tracking = (options.tracking ?? 0) * size;
  const unitsPerEm = font.unitsPerEm || 1000;
  const scale = size / unitsPerEm;

  let penX = 0;
  const glyphPaths: string[] = [];
  let previousGlyphIndex: number | null = null;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const character of text) {
    const glyph = font.charToGlyph(character);
    if (previousGlyphIndex !== null && glyph.advanceWidth) {
      penX += font.getKerningValue(font.glyphs.get(previousGlyphIndex), glyph) * scale;
    }
    const nativePath = glyph.getPath(0, 0, unitsPerEm);
    const d = serializeScaledGlyph(nativePath.commands, penX, scale);
    if (d) glyphPaths.push(d);
    const box = nativePath.getBoundingBox();
    if (Number.isFinite(box.y1)) minY = Math.min(minY, box.y1 * scale);
    if (Number.isFinite(box.y2)) maxY = Math.max(maxY, box.y2 * scale);
    penX += (glyph.advanceWidth || 0) * scale + tracking;
    previousGlyphIndex = glyph.index;
  }

  const width = Math.max(0, penX - tracking);
  const height = Number.isFinite(minY) && Number.isFinite(maxY) ? maxY - minY : size;

  return { glyphPaths, pathData: glyphPaths.join(""), width, height };
}

export function textToPath(text: string, family: FontFamilyKey, options: TextPathOptions = {}): TextPathResult {
  const { pathData, width, height } = textToGlyphPaths(text, family, options);
  return { pathData, width, height };
}

export function letterTrackingForStyle(style: string): number {
  switch (style) {
    case "tradicional":
      return 0.05;
    case "heraldico":
      return 0.04;
    case "geometrico":
      return 0.02;
    default:
      return 0;
  }
}
