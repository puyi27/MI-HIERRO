export const COMMERCIAL_SKUS = ["PACK_DIGITAL", "PACK_TALLER", "PACK_CASA"] as const;
export type CommercialSku = (typeof COMMERCIAL_SKUS)[number];

export interface CommercialSkuSpec {
  sku: CommercialSku;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  amountCents: number;
  currency: "eur";
  featured: boolean;
  deliverables: readonly string[];
  includesDxf: boolean;
  includesTechnicalPdf: boolean;
  includesFullBatch: boolean;
  includesMaterialRenders: boolean;
  includesStudioRendersHook: boolean;
}

function parsePriceCents(envNames: readonly string[], fallback: number): number {
  if (typeof process === "undefined" || !process.env) return fallback;
  for (const envName of envNames) {
    const raw = process.env[envName]?.trim();
    if (!raw) continue;
    const parsed = Number.parseInt(raw, 10);
    if (Number.isFinite(parsed) && parsed >= 100) return parsed;
  }
  return fallback;
}

export function isCommercialSku(value: unknown): value is CommercialSku {
  return typeof value === "string" && (COMMERCIAL_SKUS as readonly string[]).includes(value);
}

export function getCommercialSku(sku: CommercialSku): CommercialSkuSpec {
  switch (sku) {
    case "PACK_DIGITAL":
      return {
        sku: "PACK_DIGITAL",
        name: "Pack Digital · Bordado y Grabado",
        shortName: "Digital",
        tagline: "Para bordado en capote/polo, sellos y grabado.",
        description:
          "SVG limpio optimizado, PNG HD transparente en tinta negra y blanca y lámina editorial sin marca de agua.",
        amountCents: parsePriceCents(["STRIPE_PRICE_DIGITAL_CENTS", "STRIPE_PRICE_PACK_DIGITAL_CENTS"], 1400),
        currency: "eur",
        featured: false,
        deliverables: [
          "SVG limpio optimizado sin texto ni fondo",
          "PNG HD transparente en negro y blanco (4096 px)",
          "Lámina editorial limpia sin marca de agua",
        ],
        includesDxf: false,
        includesTechnicalPdf: false,
        includesFullBatch: false,
        includesMaterialRenders: false,
        includesStudioRendersHook: false,
      };
    case "PACK_TALLER":
      return {
        sku: "PACK_TALLER",
        name: "Pack Taller y Forja",
        shortName: "Taller y Forja",
        tagline: "El estándar para herrero, láser CNC y cuero.",
        description:
          "Todo lo del Pack Digital más archivo DXF cerrado en milímetros y ficha técnica PDF a escala con cotas.",
        amountCents: parsePriceCents(["STRIPE_PRICE_TALLER_CENTS", "STRIPE_PRICE_PACK_TALLER_CENTS"], 2400),
        currency: "eur",
        featured: true,
        deliverables: [
          "Todo lo incluido en Pack Digital",
          "DXF limpio en milímetros listo para láser/CNC/plasma",
          "PDF técnico a escala (100 / 60 / 14 mm) y guía de forjabilidad",
        ],
        includesDxf: true,
        includesTechnicalPdf: true,
        includesFullBatch: false,
        includesMaterialRenders: false,
        includesStudioRendersHook: false,
      };
    case "PACK_CASA":
      return {
        sku: "PACK_CASA",
        name: "Pack Casa Ganadera · Completo",
        shortName: "Casa Ganadera",
        tagline: "Los 5 arquetipos del lote y vistas HD de taller.",
        description:
          "Todo lo de Taller más los 5 hierros completos del lote, lámina HD para enmarcar y set de acabados HD.",
        amountCents: parsePriceCents(["STRIPE_PRICE_CASA_CENTS", "STRIPE_PRICE_PACK_CASA_CENTS"], 4400),
        currency: "eur",
        featured: false,
        deliverables: [
          "Todo lo incluido en Pack Taller y Forja",
          "Descarga de los 5 arquetipos completos del lote",
          "Lámina editorial de alta resolución lista para enmarcar",
          "Set de acabados HD sobre acero forjado, cuero y papel algodón",
        ],
        includesDxf: true,
        includesTechnicalPdf: true,
        includesFullBatch: true,
        includesMaterialRenders: true,
        includesStudioRendersHook: true,
      };
  }
}

export function listCommercialSkus(): CommercialSkuSpec[] {
  return COMMERCIAL_SKUS.map((sku) => getCommercialSku(sku));
}

export function formatEurPrice(cents: number): string {
  const euros = cents / 100;
  return Number.isInteger(euros) ? `${euros} €` : `${euros.toFixed(2).replace(".", ",")} €`;
}
