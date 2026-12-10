import type { ProfileV3, UseCaseV3 } from "@/types/forgeV3";

export type MaterialRenderMode =
  | "flat"
  | "painted_stencil"
  | "wrought_gate"
  | "deboss"
  | "embroidery"
  | "forged_steel"
  | "signet";

export const MATERIAL_VIEW_MODES = [
  "tecnica",
  "burladero",
  "almohadilla",
  "cancela",
  "capote",
  "sudadero",
  "cuero",
  "polo",
  "forja",
  "sello",
] as const;
export type MaterialViewMode = (typeof MATERIAL_VIEW_MODES)[number];

export const FORJA_STATES = ["fria", "brasa"] as const;
export type ForjaState = (typeof FORJA_STATES)[number];

export const ALMOHADILLA_COLOR_IDS = ["VERDE", "AZUL_MARINO", "MARRON"] as const;
export type AlmohadillaColorId = (typeof ALMOHADILLA_COLOR_IDS)[number];

export const ALMOHADILLA_THREAD_IDS = ["ORO", "BLANCO"] as const;
export type AlmohadillaThreadId = (typeof ALMOHADILLA_THREAD_IDS)[number];

export const POLO_COLOR_IDS = ["MARINO", "VERDE_BOTELLA", "BURDEOS", "BLANCO"] as const;
export type PoloColorId = (typeof POLO_COLOR_IDS)[number];

export const POLO_THREAD_IDS = ["ORO", "BLANCO", "MARINO"] as const;
export type PoloThreadId = (typeof POLO_THREAD_IDS)[number];

export const CAPOTE_SATIN_IDS = ["ROSA_CAPOTE", "AZUL_PURISIMA", "GRANA", "VERDE_ESPERANZA"] as const;
export type CapoteSatinId = (typeof CAPOTE_SATIN_IDS)[number];

export const CAPOTE_THREAD_IDS = ["ORO", "NEGRO", "BLANCO"] as const;
export type CapoteThreadId = (typeof CAPOTE_THREAD_IDS)[number];

export const SUDADERO_THREAD_IDS = ["ORO", "BLANCO"] as const;
export type SudaderoThreadId = (typeof SUDADERO_THREAD_IDS)[number];

export const SELLO_METAL_IDS = ["oro", "plata"] as const;
export type SelloMetalId = (typeof SELLO_METAL_IDS)[number];

export interface MaterialShowcaseConfig {
  mode: MaterialViewMode;
  forjaState: ForjaState;
  almohadillaColor: AlmohadillaColorId;
  almohadillaThread: AlmohadillaThreadId;
  poloColor: PoloColorId;
  poloThread: PoloThreadId;
  capoteSatin: CapoteSatinId;
  capoteThread: CapoteThreadId;
  sudaderoThread: SudaderoThreadId;
  selloMetal: SelloMetalId;
}

export const DEFAULT_SHOWCASE_CONFIG: MaterialShowcaseConfig = {
  mode: "burladero",
  forjaState: "fria",
  almohadillaColor: "VERDE",
  almohadillaThread: "ORO",
  poloColor: "MARINO",
  poloThread: "ORO",
  capoteSatin: "ROSA_CAPOTE",
  capoteThread: "ORO",
  sudaderoThread: "ORO",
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
  renderMode: MaterialRenderMode;
  label: string;
  shortLabel: string;
  subtitle: string;
  imagePath: string | null;
  fallbackImagePath: string | null;
  storyTintHex: string;
  storyTextLight: boolean;
  projection: MaterialSceneProjection;
  lighting: MaterialSceneLighting;
}

export const MATERIAL_SCENES: Record<MaterialViewMode, MaterialSceneSpec> = {
  tecnica: {
    id: "tecnica",
    renderMode: "flat",
    label: "Lámina técnica",
    shortLabel: "Técnica",
    subtitle: "Tinta plana #141210 de taller para validar trazos, holguras y forjabilidad.",
    imagePath: null,
    fallbackImagePath: null,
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
    renderMode: "painted_stencil",
    label: "Burladero de finca",
    shortLabel: "Burladero",
    subtitle: "Burladero taurino almagre con el hierro estarcido en blanco marfil #F5F1E8.",
    imagePath: "/mockups/burladero.webp",
    fallbackImagePath: null,
    storyTintHex: "#7A231D",
    storyTextLight: true,
    projection: { shape: "rect", centerX: 0.5, centerY: 0.53, widthRatio: 0.28, heightRatio: 0.28 },
    lighting: {
      ambient: 0.96,
      diffuse: 0,
      specular: 0,
      shininess: 1,
      displacementScale: 1,
      bevelRadiusPx: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      shadowBlurPx: 0,
      shadowOpacity: 0,
    },
  },
  almohadilla: {
    id: "almohadilla",
    renderMode: "embroidery",
    label: "Almohadilla de plaza · Merch",
    shortLabel: "Almohadilla",
    subtitle: "Almohadilla taurina con cinta nacional y hierro bordado en esquina inferior.",
    imagePath: "/mockups/almohadilla.webp",
    fallbackImagePath: null,
    storyTintHex: "#1E4D36",
    storyTextLight: true,
    projection: { shape: "rect", centerX: 0.72, centerY: 0.68, widthRatio: 0.17, heightRatio: 0.17 },
    lighting: {
      ambient: 0.56,
      diffuse: 0.58,
      specular: 0.62,
      shininess: 24,
      displacementScale: 1,
      bevelRadiusPx: 2,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      shadowBlurPx: 0,
      shadowOpacity: 0,
    },
  },
  cancela: {
    id: "cancela",
    renderMode: "wrought_gate",
    label: "Cancela de finca",
    shortLabel: "Cancela",
    subtitle: "Hierro forjado negro integrado en el centro superior de la cancela entre pilares.",
    imagePath: "/mockups/cancela.webp",
    fallbackImagePath: null,
    storyTintHex: "#1D1B18",
    storyTextLight: true,
    projection: { shape: "rect", centerX: 0.5, centerY: 0.245, widthRatio: 0.11, heightRatio: 0.11 },
    lighting: {
      ambient: 0.52,
      diffuse: 0.48,
      specular: 0.42,
      shininess: 26,
      displacementScale: 0,
      bevelRadiusPx: 2,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      shadowBlurPx: 0,
      shadowOpacity: 0,
    },
  },
  capote: {
    id: "capote",
    renderMode: "embroidery",
    label: "Capote taurino",
    shortLabel: "Capote",
    subtitle: "Capote exterior en sarga rosa o seda de paseo bordado en torzal artesanal.",
    imagePath: "/mockups/capote.webp",
    fallbackImagePath: null,
    storyTintHex: "#C82368",
    storyTextLight: true,
    projection: { shape: "rect", centerX: 0.5, centerY: 0.56, widthRatio: 0.22, heightRatio: 0.22 },
    lighting: {
      ambient: 0.54,
      diffuse: 0.6,
      specular: 0.68,
      shininess: 26,
      displacementScale: 2,
      bevelRadiusPx: 3,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      shadowBlurPx: 0,
      shadowOpacity: 0,
    },
  },
  sudadero: {
    id: "sudadero",
    renderMode: "embroidery",
    label: "Sudadero ecuestre · Doma",
    shortLabel: "Sudadero",
    subtitle: "Mantilla acolchada azul marino de doma con ribete dorado y hierro bordado en esquina.",
    imagePath: "/mockups/sudadero.webp",
    fallbackImagePath: null,
    storyTintHex: "#1B2844",
    storyTextLight: true,
    projection: { shape: "rect", centerX: 0.72, centerY: 0.66, widthRatio: 0.17, heightRatio: 0.17 },
    lighting: {
      ambient: 0.56,
      diffuse: 0.58,
      specular: 0.62,
      shininess: 24,
      displacementScale: 1,
      bevelRadiusPx: 2,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      shadowBlurPx: 0,
      shadowOpacity: 0,
    },
  },
  cuero: {
    id: "cuero",
    renderMode: "deboss",
    label: "Llavero de cuero artesanal",
    shortLabel: "Cuero",
    subtitle: "Llavero de vaquetilla con el hierro grabado a fuego en bajorrelieve.",
    imagePath: "/mockups/cuero.webp",
    fallbackImagePath: null,
    storyTintHex: "#6E4323",
    storyTextLight: true,
    projection: { shape: "rect", centerX: 0.5, centerY: 0.62, widthRatio: 0.23, heightRatio: 0.23 },
    lighting: {
      ambient: 0.54,
      diffuse: 0.52,
      specular: 0.14,
      shininess: 14,
      displacementScale: 1,
      bevelRadiusPx: 3,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      shadowBlurPx: 0,
      shadowOpacity: 0,
    },
  },
  polo: {
    id: "polo",
    renderMode: "embroidery",
    label: "Polo campero",
    shortLabel: "Polo",
    subtitle: "Polo de piqué con bordado en pecho izquierdo a escala real de sastrería.",
    imagePath: "/mockups/polo.webp",
    fallbackImagePath: "/mockups/capote.webp",
    storyTintHex: "#182A4A",
    storyTextLight: true,
    projection: { shape: "rect", centerX: 0.62, centerY: 0.49, widthRatio: 0.12, heightRatio: 0.12 },
    lighting: {
      ambient: 0.56,
      diffuse: 0.58,
      specular: 0.54,
      shininess: 22,
      displacementScale: 1,
      bevelRadiusPx: 2,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      shadowBlurPx: 0,
      shadowOpacity: 0,
    },
  },
  forja: {
    id: "forja",
    renderMode: "forged_steel",
    label: "Hierro de fragua",
    shortLabel: "Forja",
    subtitle: "Acero pavonado a martillo sobre yunque de fragua.",
    imagePath: "/mockups/forja.webp",
    fallbackImagePath: null,
    storyTintHex: "#141210",
    storyTextLight: true,
    projection: { shape: "rect", centerX: 0.5, centerY: 0.5, widthRatio: 0.44, heightRatio: 0.44 },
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
      shadowOpacity: 0.88,
    },
  },
  sello: {
    id: "sello",
    renderMode: "signet",
    label: "Anillo sello",
    shortLabel: "Sello",
    subtitle: "Tabla ovalada sobre piedra oscura en microfusión artesanal.",
    imagePath: "/mockups/sello.webp",
    fallbackImagePath: null,
    storyTintHex: "#12100E",
    storyTextLight: true,
    projection: { shape: "oval", centerX: 0.5, centerY: 0.5, widthRatio: 0.26, heightRatio: 0.28 },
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
};

export interface AlmohadillaColorSpec {
  id: AlmohadillaColorId;
  label: string;
  hex: string;
  rgb: readonly [number, number, number];
}

export const ALMOHADILLA_COLORS: Record<AlmohadillaColorId, AlmohadillaColorSpec> = {
  VERDE: { id: "VERDE", label: "Verde", hex: "#1E4D36", rgb: [30, 77, 54] },
  AZUL_MARINO: { id: "AZUL_MARINO", label: "Azul Marino", hex: "#192B4D", rgb: [25, 43, 77] },
  MARRON: { id: "MARRON", label: "Marrón", hex: "#5C3B28", rgb: [92, 59, 40] },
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
  BLANCO: { id: "BLANCO", label: "Blanco Piqué", hex: "#EDE8DF", rgb: [237, 232, 223] },
};

export interface CapoteSatinSpec {
  id: CapoteSatinId;
  label: string;
  hex: string;
  rgb: readonly [number, number, number];
}

export const CAPOTE_SATINS: Record<CapoteSatinId, CapoteSatinSpec> = {
  ROSA_CAPOTE: { id: "ROSA_CAPOTE", label: "Rosa Capote", hex: "#C82368", rgb: [200, 35, 104] },
  AZUL_PURISIMA: { id: "AZUL_PURISIMA", label: "Azul Purísima", hex: "#1B3B78", rgb: [27, 59, 120] },
  GRANA: { id: "GRANA", label: "Grana", hex: "#7A1622", rgb: [122, 22, 34] },
  VERDE_ESPERANZA: { id: "VERDE_ESPERANZA", label: "Verde Esperanza", hex: "#184D37", rgb: [24, 77, 55] },
};

export interface CapoteThreadSpec {
  id: string;
  label: string;
  highlightHex: string;
  baseHex: string;
  shadowHex: string;
  highlightRgb: readonly [number, number, number];
  baseRgb: readonly [number, number, number];
  shadowRgb: readonly [number, number, number];
}

export const ALMOHADILLA_THREADS: Record<AlmohadillaThreadId, CapoteThreadSpec> = {
  ORO: {
    id: "ORO",
    label: "Oro",
    highlightHex: "#F3DE9E",
    baseHex: "#C69B3A",
    shadowHex: "#6B4C12",
    highlightRgb: [243, 222, 158],
    baseRgb: [198, 155, 58],
    shadowRgb: [107, 76, 18],
  },
  BLANCO: {
    id: "BLANCO",
    label: "Blanco",
    highlightHex: "#FFFFFF",
    baseHex: "#F4F0E8",
    shadowHex: "#968E82",
    highlightRgb: [255, 255, 255],
    baseRgb: [244, 240, 232],
    shadowRgb: [150, 142, 130],
  },
};

export const POLO_THREADS: Record<PoloThreadId, CapoteThreadSpec> = {
  ORO: {
    id: "ORO",
    label: "Oro",
    highlightHex: "#F3DE9E",
    baseHex: "#C69B3A",
    shadowHex: "#6B4C12",
    highlightRgb: [243, 222, 158],
    baseRgb: [198, 155, 58],
    shadowRgb: [107, 76, 18],
  },
  BLANCO: {
    id: "BLANCO",
    label: "Blanco",
    highlightHex: "#FFFFFF",
    baseHex: "#EFEAE0",
    shadowHex: "#8C857A",
    highlightRgb: [255, 255, 255],
    baseRgb: [239, 234, 224],
    shadowRgb: [140, 133, 122],
  },
  MARINO: {
    id: "MARINO",
    label: "Marino",
    highlightHex: "#4F6D9E",
    baseHex: "#1B3156",
    shadowHex: "#0B1628",
    highlightRgb: [79, 109, 158],
    baseRgb: [27, 49, 86],
    shadowRgb: [11, 22, 40],
  },
};

export const CAPOTE_THREADS: Record<CapoteThreadId, CapoteThreadSpec> = {
  ORO: {
    id: "ORO",
    label: "Oro",
    highlightHex: "#F3DE9E",
    baseHex: "#C69B3A",
    shadowHex: "#6B4C12",
    highlightRgb: [243, 222, 158],
    baseRgb: [198, 155, 58],
    shadowRgb: [107, 76, 18],
  },
  NEGRO: {
    id: "NEGRO",
    label: "Negro",
    highlightHex: "#5B5854",
    baseHex: "#1C1B19",
    shadowHex: "#080807",
    highlightRgb: [91, 88, 84],
    baseRgb: [28, 27, 25],
    shadowRgb: [8, 8, 7],
  },
  BLANCO: {
    id: "BLANCO",
    label: "Blanco",
    highlightHex: "#FFFFFF",
    baseHex: "#F4F0E8",
    shadowHex: "#948C80",
    highlightRgb: [255, 255, 255],
    baseRgb: [244, 240, 232],
    shadowRgb: [148, 140, 128],
  },
};

export const SUDADERO_THREADS: Record<SudaderoThreadId, CapoteThreadSpec> = {
  ORO: {
    id: "ORO",
    label: "Oro",
    highlightHex: "#F3DE9E",
    baseHex: "#C69B3A",
    shadowHex: "#6B4C12",
    highlightRgb: [243, 222, 158],
    baseRgb: [198, 155, 58],
    shadowRgb: [107, 76, 18],
  },
  BLANCO: {
    id: "BLANCO",
    label: "Blanco",
    highlightHex: "#FFFFFF",
    baseHex: "#F4F0E8",
    shadowHex: "#948C80",
    highlightRgb: [255, 255, 255],
    baseRgb: [244, 240, 232],
    shadowRgb: [148, 140, 128],
  },
};

export const PROFILE_SHOWCASE_MODES: Record<ProfileV3, readonly MaterialViewMode[]> = {
  GANADERIA_BRAVA: ["burladero", "cancela", "forja", "cuero", "polo", "tecnica"],
  YEGUADA_PRE: ["sudadero", "cancela", "cuero", "forja", "polo", "tecnica"],
  NOVILLERO: ["capote", "almohadilla", "polo", "cuero", "sello", "tecnica"],
  PARTICULAR: ["cancela", "sello", "cuero", "polo", "forja", "tecnica"],
};

export const PROFILE_SHOWCASE_HEADING: Record<ProfileV3, string> = {
  GANADERIA_BRAVA: "Escaparate de finca y ganadería",
  YEGUADA_PRE: "Escaparate de yeguada PRE",
  NOVILLERO: "Escaparate de torero y merch",
  PARTICULAR: "Escaparate de casa y finca",
};

export function showcaseModesForProfile(profile: ProfileV3, showAll = false): readonly MaterialViewMode[] {
  const curated = PROFILE_SHOWCASE_MODES[profile];
  if (!showAll) return curated;
  return [...curated, ...MATERIAL_VIEW_MODES.filter((mode) => !curated.includes(mode))];
}

export function defaultMaterialForProfile(profile: ProfileV3, _useCase: UseCaseV3 = "FORJA_FISICA"): MaterialViewMode {
  return PROFILE_SHOWCASE_MODES[profile][0];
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
  if (config.mode === "almohadilla") {
    params.set("cushion", config.almohadillaColor);
    params.set("cushionThread", config.almohadillaThread);
  }
  if (config.mode === "polo") {
    params.set("polo", config.poloColor);
    params.set("poloThread", config.poloThread);
  }
  if (config.mode === "capote") {
    params.set("satin", config.capoteSatin);
    params.set("thread", config.capoteThread);
  }
  if (config.mode === "sudadero") {
    params.set("sudaderoThread", config.sudaderoThread);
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
  almohadillaColor: AlmohadillaColorId;
  almohadillaThread: AlmohadillaThreadId;
  poloColor: PoloColorId;
  poloThread: PoloThreadId;
  capoteSatin: CapoteSatinId;
  capoteThread: CapoteThreadId;
  sudaderoThread: SudaderoThreadId;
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
  const rawCushion = (params.get("cushion") ?? "").trim().toUpperCase();
  const almohadillaColor: AlmohadillaColorId = (ALMOHADILLA_COLOR_IDS as readonly string[]).includes(rawCushion)
    ? (rawCushion as AlmohadillaColorId)
    : DEFAULT_SHOWCASE_CONFIG.almohadillaColor;
  const rawCushionThread = (params.get("cushionThread") ?? "").trim().toUpperCase();
  const almohadillaThread: AlmohadillaThreadId = (ALMOHADILLA_THREAD_IDS as readonly string[]).includes(rawCushionThread)
    ? (rawCushionThread as AlmohadillaThreadId)
    : DEFAULT_SHOWCASE_CONFIG.almohadillaThread;
  const rawPolo = (params.get("polo") ?? "").trim().toUpperCase();
  const poloColor: PoloColorId = (POLO_COLOR_IDS as readonly string[]).includes(rawPolo)
    ? (rawPolo as PoloColorId)
    : DEFAULT_SHOWCASE_CONFIG.poloColor;
  const rawPoloThread = (params.get("poloThread") ?? "").trim().toUpperCase();
  const rawThread = (params.get("thread") ?? "").trim().toUpperCase();
  const poloThread: PoloThreadId = (POLO_THREAD_IDS as readonly string[]).includes(rawPoloThread)
    ? (rawPoloThread as PoloThreadId)
    : (POLO_THREAD_IDS as readonly string[]).includes(rawThread)
      ? (rawThread as PoloThreadId)
      : DEFAULT_SHOWCASE_CONFIG.poloThread;
  const rawSatin = (params.get("satin") ?? "").trim().toUpperCase();
  const capoteSatin: CapoteSatinId = (CAPOTE_SATIN_IDS as readonly string[]).includes(rawSatin)
    ? (rawSatin as CapoteSatinId)
    : DEFAULT_SHOWCASE_CONFIG.capoteSatin;
  const capoteThread: CapoteThreadId = (CAPOTE_THREAD_IDS as readonly string[]).includes(rawThread)
    ? (rawThread as CapoteThreadId)
    : DEFAULT_SHOWCASE_CONFIG.capoteThread;
  const rawSudaderoThread = (params.get("sudaderoThread") ?? "").trim().toUpperCase();
  const sudaderoThread: SudaderoThreadId = (SUDADERO_THREAD_IDS as readonly string[]).includes(rawSudaderoThread)
    ? (rawSudaderoThread as SudaderoThreadId)
    : DEFAULT_SHOWCASE_CONFIG.sudaderoThread;
  const rawMetal = (params.get("metal") ?? "").trim().toLowerCase();
  const selloMetal: SelloMetalId = (SELLO_METAL_IDS as readonly string[]).includes(rawMetal)
    ? (rawMetal as SelloMetalId)
    : DEFAULT_SHOWCASE_CONFIG.selloMetal;
  return {
    mode,
    brasa,
    almohadillaColor,
    almohadillaThread,
    poloColor,
    poloThread,
    capoteSatin,
    capoteThread,
    sudaderoThread,
    selloMetal,
  };
}
