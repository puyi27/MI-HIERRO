import type { ProfileV3, UseCaseV3 } from "@/types/forgeV3";

export const MATERIAL_VIEW_MODES = ["tecnica", "burladero", "forja", "cuero", "polo", "capote", "sello", "cancela"] as const;
export type MaterialViewMode = (typeof MATERIAL_VIEW_MODES)[number];

export const FORJA_STATES = ["fria", "brasa"] as const;
export type ForjaState = (typeof FORJA_STATES)[number];

export const BURLADERO_PAINT_IDS = ["BLANCO_CAL", "ORO_ALBERO"] as const;
export type BurladeroPaintId = (typeof BURLADERO_PAINT_IDS)[number];

export const POLO_COLOR_IDS = ["MARINO", "VERDE_BOTELLA", "BURDEOS", "ROSA_CAPOTE", "BLANCO"] as const;
export type PoloColorId = (typeof POLO_COLOR_IDS)[number];

export const CAPOTE_INK_IDS = ["NEGRA", "AZUL", "GRANA"] as const;
export type CapoteInkId = (typeof CAPOTE_INK_IDS)[number];

export const CAPOTE_SATIN_IDS = ["AZUL_PURISIMA", "GRANA", "BLANCO_MARFIL", "VERDE_ESPERANZA"] as const;
export type CapoteSatinId = (typeof CAPOTE_SATIN_IDS)[number];

export const CAPOTE_THREAD_IDS = ["ORO", "PLATA", "AZABACHE", "ROSA_CAPOTE"] as const;
export type CapoteThreadId = (typeof CAPOTE_THREAD_IDS)[number];

export const SELLO_METAL_IDS = ["oro", "plata"] as const;
export type SelloMetalId = (typeof SELLO_METAL_IDS)[number];

export interface MaterialShowcaseConfig {
  mode: MaterialViewMode;
  forjaState: ForjaState;
  burladeroPaint: BurladeroPaintId;
  poloColor: PoloColorId;
  poloThread: CapoteThreadId;
  capoteInk: CapoteInkId;
  capoteSatin: CapoteSatinId;
  capoteThread: CapoteThreadId;
  selloMetal: SelloMetalId;
}

export const DEFAULT_SHOWCASE_CONFIG: MaterialShowcaseConfig = {
  mode: "forja",
  forjaState: "fria",
  burladeroPaint: "BLANCO_CAL",
  poloColor: "MARINO",
  poloThread: "ORO",
  capoteInk: "NEGRA",
  capoteSatin: "GRANA",
  capoteThread: "ORO",
  selloMetal: "oro",
};

export interface MaterialSceneProjection {
  shape: "rect" | "oval";
  centerX: number;
  centerY: number;
  widthRatio: number;
  heightRatio: number;
}

export interface MaterialSceneLighting {
  ambient: number;
  diffuse: number;
  specular: number;
  shininess: number;
  displacementScale: number;
  bevelRadiusPx: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
  shadowBlurPx: number;
  shadowOpacity: number;
}

export interface MaterialSceneSpec {
  id: MaterialViewMode;
  label: string;
  shortLabel: string;
  subtitle: string;
  imagePath: string | null;
  storyTintHex: string;
  storyTextLight: boolean;
  projection: MaterialSceneProjection;
  lighting: MaterialSceneLighting;
}

export const MATERIAL_SCENES: Record<MaterialViewMode, MaterialSceneSpec> = {
  tecnica: {
    id: "tecnica",
    label: "Lámina técnica",
    shortLabel: "Técnica",
    subtitle: "Tinta plana de taller para validar trazos, holguras y forjabilidad.",
    imagePath: null,
    storyTintHex: "#151311",
    storyTextLight: true,
    projection: { shape: "rect", centerX: 0.5, centerY: 0.5, widthRatio: 0.78, heightRatio: 0.78 },
    lighting: {
      ambient: 1,
      diffuse: 0,
      specular: 0,
      shininess: 1,
      displacementScale: 0,
      bevelRadiusPx: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      shadowBlurPx: 0,
      shadowOpacity: 0,
    },
  },
  burladero: {
    id: "burladero",
    label: "Burladero de finca",
    shortLabel: "Burladero",
    subtitle: "Tabla roja de tentadero con marco tradicional encalado y hierro centrado.",
    imagePath: "/mockups/burladero.webp",
    storyTintHex: "#7A2018",
    storyTextLight: true,
    projection: { shape: "rect", centerX: 0.5, centerY: 0.6, widthRatio: 0.28, heightRatio: 0.28 },
    lighting: {
      ambient: 0.54,
      diffuse: 0.44,
      specular: 0.1,
      shininess: 10,
      displacementScale: 2,
      bevelRadiusPx: 1,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      shadowBlurPx: 1,
      shadowOpacity: 0,
    },
  },
  forja: {
    id: "forja",
    label: "Acero forjado",
    shortLabel: "Forja",
    subtitle: "Acero martilleado y peltre bruñido en alto relieve sobre yunque.",
    imagePath: "/mockups/forja.webp",
    storyTintHex: "#141210",
    storyTextLight: true,
    projection: { shape: "rect", centerX: 0.5, centerY: 0.5, widthRatio: 0.5, heightRatio: 0.5 },
    lighting: {
      ambient: 0.44,
      diffuse: 0.72,
      specular: 1,
      shininess: 32,
      displacementScale: 2,
      bevelRadiusPx: 5,
      shadowOffsetX: 8,
      shadowOffsetY: 12,
      shadowBlurPx: 14,
      shadowOpacity: 0.9,
    },
  },
  polo: {
    id: "polo",
    label: "Polo campero",
    shortLabel: "Polo",
    subtitle: "Piqué de algodón bordado en pecho a escala real de sastrería.",
    imagePath: "/mockups/polo.webp",
    storyTintHex: "#182A4A",
    storyTextLight: true,
    projection: { shape: "rect", centerX: 0.67, centerY: 0.47, widthRatio: 0.19, heightRatio: 0.19 },
    lighting: {
      ambient: 0.52,
      diffuse: 0.62,
      specular: 0.56,
      shininess: 24,
      displacementScale: 2,
      bevelRadiusPx: 2,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      shadowBlurPx: 1,
      shadowOpacity: 0,
    },
  },
  capote: {
    id: "capote",
    label: "Capote de brega",
    shortLabel: "Capote",
    subtitle: "Albero y esclavina magenta estampado en tinta mate bajo el cuello.",
    imagePath: "/mockups/capote.webp",
    storyTintHex: "#DFB928",
    storyTextLight: false,
    projection: { shape: "rect", centerX: 0.5, centerY: 0.44, widthRatio: 0.32, heightRatio: 0.32 },
    lighting: {
      ambient: 0.52,
      diffuse: 0.42,
      specular: 0.08,
      shininess: 8,
      displacementScale: 2,
      bevelRadiusPx: 1,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      shadowBlurPx: 1,
      shadowOpacity: 0,
    },
  },
  cuero: {
    id: "cuero",
    label: "Cuero y marroquinería",
    shortLabel: "Cuero",
    subtitle: "Vaquetilla de guarnicionería con hierro grabado a fuego en bajorrelieve.",
    imagePath: "/mockups/cuero.webp",
    storyTintHex: "#6E4323",
    storyTextLight: true,
    projection: { shape: "rect", centerX: 0.5, centerY: 0.5, widthRatio: 0.38, heightRatio: 0.38 },
    lighting: {
      ambient: 0.54,
      diffuse: 0.52,
      specular: 0.18,
      shininess: 14,
      displacementScale: 2,
      bevelRadiusPx: 4,
      shadowOffsetX: -2,
      shadowOffsetY: -3,
      shadowBlurPx: 6,
      shadowOpacity: 0.72,
    },
  },
  sello: {
    id: "sello",
    label: "Anillo sello",
    shortLabel: "Sello",
    subtitle: "Tabla ovalada de anillo sello en microfusión artesanal.",
    imagePath: "/mockups/sello.webp",
    storyTintHex: "#12100E",
    storyTextLight: true,
    projection: { shape: "oval", centerX: 0.5, centerY: 0.5, widthRatio: 0.34, heightRatio: 0.4 },
    lighting: {
      ambient: 0.4,
      diffuse: 0.65,
      specular: 0.96,
      shininess: 46,
      displacementScale: 1,
      bevelRadiusPx: 3,
      shadowOffsetX: 2,
      shadowOffsetY: 3,
      shadowBlurPx: 5,
      shadowOpacity: 0.68,
    },
  },
  cancela: {
    id: "cancela",
    label: "Cancela de finca",
    shortLabel: "Cancela",
    subtitle: "Hierro forjado en el pilar encalado de entrada junto a la dehesa de encinas.",
    imagePath: "/mockups/cancela.webp",
    storyTintHex: "#ECE5D9",
    storyTextLight: false,
    projection: { shape: "rect", centerX: 0.18, centerY: 0.64, widthRatio: 0.24, heightRatio: 0.24 },
    lighting: {
      ambient: 0.48,
      diffuse: 0.5,
      specular: 0.36,
      shininess: 22,
      displacementScale: 2,
      bevelRadiusPx: 3,
      shadowOffsetX: 8,
      shadowOffsetY: 10,
      shadowBlurPx: 10,
      shadowOpacity: 0.52,
    },
  },
};

export interface BurladeroPaintSpec {
  id: BurladeroPaintId;
  label: string;
  swatchHex: string;
  rgb: readonly [number, number, number];
}

export const BURLADERO_PAINTS: Record<BurladeroPaintId, BurladeroPaintSpec> = {
  BLANCO_CAL: {
    id: "BLANCO_CAL",
    label: "Blanco Cal",
    swatchHex: "#EFEBE0",
    rgb: [239, 235, 224],
  },
  ORO_ALBERO: {
    id: "ORO_ALBERO",
    label: "Ocre Albero",
    swatchHex: "#D8A447",
    rgb: [216, 164, 71],
  },
};

export interface PoloColorSpec {
  id: PoloColorId;
  label: string;
  hex: string;
  rgb: readonly [number, number, number];
}

export const POLO_COLORS: Record<PoloColorId, PoloColorSpec> = {
  MARINO: { id: "MARINO", label: "Azul Marino", hex: "#182A4A", rgb: [24, 42, 74] },
  VERDE_BOTELLA: { id: "VERDE_BOTELLA", label: "Verde Botella", hex: "#163D2E", rgb: [22, 61, 46] },
  BURDEOS: { id: "BURDEOS", label: "Burdeos", hex: "#621622", rgb: [98, 22, 34] },
  ROSA_CAPOTE: { id: "ROSA_CAPOTE", label: "Rosa Capote", hex: "#BE156A", rgb: [190, 21, 106] },
  BLANCO: { id: "BLANCO", label: "Blanco Piqué", hex: "#EDE8DF", rgb: [237, 232, 223] },
};

export interface CapoteSatinSpec {
  id: CapoteSatinId;
  label: string;
  hex: string;
  rgb: readonly [number, number, number];
}

export const CAPOTE_SATINS: Record<CapoteSatinId, CapoteSatinSpec> = {
  AZUL_PURISIMA: { id: "AZUL_PURISIMA", label: "Azul Purísima", hex: "#1B3B78", rgb: [27, 59, 120] },
  GRANA: { id: "GRANA", label: "Grana", hex: "#7A1622", rgb: [122, 22, 34] },
  BLANCO_MARFIL: { id: "BLANCO_MARFIL", label: "Blanco Marfil", hex: "#EFE6D5", rgb: [239, 230, 213] },
  VERDE_ESPERANZA: { id: "VERDE_ESPERANZA", label: "Verde Esperanza", hex: "#184D37", rgb: [24, 77, 55] },
};

export interface CapoteThreadSpec {
  id: CapoteThreadId;
  label: string;
  highlightHex: string;
  baseHex: string;
  shadowHex: string;
  highlightRgb: readonly [number, number, number];
  baseRgb: readonly [number, number, number];
  shadowRgb: readonly [number, number, number];
}

export const CAPOTE_THREADS: Record<CapoteThreadId, CapoteThreadSpec> = {
  ORO: {
    id: "ORO",
    label: "Oro",
    highlightHex: "#FFF4C4",
    baseHex: "#D4A33E",
    shadowHex: "#7A5410",
    highlightRgb: [255, 244, 196],
    baseRgb: [212, 163, 62],
    shadowRgb: [122, 84, 16],
  },
  PLATA: {
    id: "PLATA",
    label: "Plata",
    highlightHex: "#FFFFFF",
    baseHex: "#C7CED6",
    shadowHex: "#5B636E",
    highlightRgb: [255, 255, 255],
    baseRgb: [199, 206, 214],
    shadowRgb: [91, 99, 110],
  },
  AZABACHE: {
    id: "AZABACHE",
    label: "Azabache",
    highlightHex: "#62605E",
    baseHex: "#1E1D1B",
    shadowHex: "#080807",
    highlightRgb: [98, 96, 94],
    baseRgb: [30, 29, 27],
    shadowRgb: [8, 8, 7],
  },
  ROSA_CAPOTE: {
    id: "ROSA_CAPOTE",
    label: "Rosa Capote",
    highlightHex: "#FF8FC9",
    baseHex: "#C41672",
    shadowHex: "#660839",
    highlightRgb: [255, 143, 201],
    baseRgb: [196, 22, 114],
    shadowRgb: [102, 8, 57],
  },
};

export interface CapoteInkSpec {
  id: CapoteInkId;
  label: string;
  hex: string;
  rgb: readonly [number, number, number];
}

export const CAPOTE_INKS: Record<CapoteInkId, CapoteInkSpec> = {
  NEGRA: { id: "NEGRA", label: "Tinta Negra", hex: "#1B1917", rgb: [27, 25, 23] },
  AZUL: { id: "AZUL", label: "Azul Sastre", hex: "#1B2F54", rgb: [27, 47, 84] },
  GRANA: { id: "GRANA", label: "Tinta Grana", hex: "#6B1624", rgb: [107, 22, 36] },
};

export function materialsForProfile(profile: ProfileV3): MaterialViewMode[] {
  switch (profile) {
    case "GANADERIA_BRAVA":
      return ["forja", "cancela", "burladero", "cuero", "polo", "tecnica"];
    case "YEGUADA_PRE":
      return ["cuero", "forja", "cancela", "burladero", "polo", "tecnica"];
    case "NOVILLERO":
      return ["capote", "polo", "cuero", "sello", "burladero", "tecnica"];
    case "PARTICULAR":
      return ["cancela", "burladero", "sello", "cuero", "polo", "tecnica"];
  }
}

export function defaultMaterialForProfile(profile: ProfileV3, useCase: UseCaseV3 = "FORJA_FISICA"): MaterialViewMode {
  switch (profile) {
    case "GANADERIA_BRAVA":
      return useCase === "DIGITAL" ? "burladero" : useCase === "MARROQUINERIA" ? "cuero" : "forja";
    case "NOVILLERO":
      return useCase === "DIGITAL" ? "polo" : "capote";
    case "YEGUADA_PRE":
      return useCase === "BORDADO_CAPOTE" ? "polo" : useCase === "DIGITAL" ? "burladero" : "cuero";
    case "PARTICULAR":
      if (useCase === "JOYERIA_SELLO") return "sello";
      if (useCase === "MARROQUINERIA") return "cuero";
      if (useCase === "BORDADO_CAPOTE") return "polo";
      if (useCase === "DIGITAL") return "burladero";
      return "cancela";
  }
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function extractIronWeightFromLuminance(luminance: number, xRatio: number, yRatio: number): number {
  if (xRatio > 0.72 && yRatio > 0.89) return 0;
  if (xRatio < 0.06 || xRatio > 0.94 || yRatio < 0.06 || yRatio > 0.94) return 0;
  return 1 - smoothstep(48, 128, luminance);
}

export function buildStoryMaterialUrl(baseStoryUrl: string, config: MaterialShowcaseConfig): string {
  const params = new URLSearchParams();
  if (config.mode === "forja" && config.forjaState === "brasa") {
    params.set("material", "brasa");
  } else {
    params.set("material", config.mode);
  }
  if (config.mode === "burladero") {
    params.set("paint", config.burladeroPaint);
  }
  if (config.mode === "polo") {
    params.set("polo", config.poloColor);
    params.set("thread", config.poloThread);
  }
  if (config.mode === "capote") {
    params.set("ink", config.capoteInk);
  }
  if (config.mode === "sello") {
    params.set("metal", config.selloMetal);
  }
  const separator = baseStoryUrl.includes("?") ? "&" : "?";
  return `${baseStoryUrl}${separator}${params.toString()}`;
}

export interface ParsedStoryMaterialQuery {
  mode: MaterialViewMode;
  brasa: boolean;
  burladeroPaint: BurladeroPaintId;
  poloColor: PoloColorId;
  poloThread: CapoteThreadId;
  capoteInk: CapoteInkId;
  capoteSatin: CapoteSatinId;
  capoteThread: CapoteThreadId;
  selloMetal: SelloMetalId;
}

export function parseStoryMaterialQuery(urlOrSearchParams: URL | URLSearchParams): ParsedStoryMaterialQuery {
  const params = urlOrSearchParams instanceof URL ? urlOrSearchParams.searchParams : urlOrSearchParams;
  const rawMaterial = (params.get("material") ?? "").trim().toLowerCase();
  const brasa = rawMaterial === "brasa";
  const mode: MaterialViewMode =
    rawMaterial === "brasa"
      ? "forja"
      : (MATERIAL_VIEW_MODES as readonly string[]).includes(rawMaterial)
        ? (rawMaterial as MaterialViewMode)
        : "tecnica";
  const rawPaint = (params.get("paint") ?? "").trim().toUpperCase();
  const burladeroPaint: BurladeroPaintId = (BURLADERO_PAINT_IDS as readonly string[]).includes(rawPaint)
    ? (rawPaint as BurladeroPaintId)
    : DEFAULT_SHOWCASE_CONFIG.burladeroPaint;
  const rawPolo = (params.get("polo") ?? "").trim().toUpperCase();
  const poloColor: PoloColorId = (POLO_COLOR_IDS as readonly string[]).includes(rawPolo)
    ? (rawPolo as PoloColorId)
    : DEFAULT_SHOWCASE_CONFIG.poloColor;
  const rawInk = (params.get("ink") ?? "").trim().toUpperCase();
  const capoteInk: CapoteInkId = (CAPOTE_INK_IDS as readonly string[]).includes(rawInk)
    ? (rawInk as CapoteInkId)
    : DEFAULT_SHOWCASE_CONFIG.capoteInk;
  const rawSatin = (params.get("satin") ?? "").trim().toUpperCase();
  const capoteSatin: CapoteSatinId = (CAPOTE_SATIN_IDS as readonly string[]).includes(rawSatin)
    ? (rawSatin as CapoteSatinId)
    : DEFAULT_SHOWCASE_CONFIG.capoteSatin;
  const rawThread = (params.get("thread") ?? "").trim().toUpperCase();
  const parsedThread: CapoteThreadId = (CAPOTE_THREAD_IDS as readonly string[]).includes(rawThread)
    ? (rawThread as CapoteThreadId)
    : DEFAULT_SHOWCASE_CONFIG.capoteThread;
  const capoteThread = parsedThread;
  const poloThread = (CAPOTE_THREAD_IDS as readonly string[]).includes(rawThread)
    ? (rawThread as CapoteThreadId)
    : DEFAULT_SHOWCASE_CONFIG.poloThread;
  const rawMetal = (params.get("metal") ?? "").trim().toLowerCase();
  const selloMetal: SelloMetalId = (SELLO_METAL_IDS as readonly string[]).includes(rawMetal)
    ? (rawMetal as SelloMetalId)
    : DEFAULT_SHOWCASE_CONFIG.selloMetal;
  return { mode, brasa, burladeroPaint, poloColor, poloThread, capoteInk, capoteSatin, capoteThread, selloMetal };
}
