import {
  V3_ARCHETYPE_META,
  V3_USE_CASE_META,
  type ArchetypeV3,
  type FinialChoiceV3,
  type FinialV3,
  type ProfileV3,
  type SchoolV3,
  type StructureV3,
  type UseCaseV3,
} from "@/types/forgeV3";

export const BLACKSMITH_NOTE_MAX = 140;

export const CANON_GLOBAL_RULES = {
  historicalStyle: "Boletín de la Unión de Criadores",
  ink: { foreground: "#000000", background: "#FFFFFF" },
  whiteMarginRatio: 0.2,
  reading: "left-to-right",
  initialsOnly: true,
  singleFlatBar: true,
  weldedSinglePiece: true,
  noAnimalReference: true,
  noLetterMirroring: true,
} as const;

export const CANON_DIRECTIVES = [
  {
    es: "Elegancia ecuestre y sastrería clásica española: hierro ganadero de Jerez y Sevilla, sobrio, noble y proporcionado.",
    en: "Classic Spanish equestrian and ranching branding iron craft: sober Jerez and Seville heritage, noble proportions and refined clean strokes.",
  },
  {
    es: "Tinta plana negra #000000 sobre fondo blanco #FFFFFF, con máximo contraste bicromático.",
    en: "Flat pure black #000000 ink on pure white #FFFFFF background, solid high-contrast monochrome.",
  },
  {
    es: "Grosor de trazo uniforme y margen blanco generoso en todo el perímetro.",
    en: "Uniform wrought-iron bar thickness and generous white margin on every side.",
  },
  {
    es: "Lectura estricta de izquierda a derecha con anatomía intacta y erguida de las letras.",
    en: "Strict left-to-right horizontal reading of upright intact classic letterforms.",
  },
  {
    es: "Un único gesto arquitectónico elegante por marca, con pies acampanados de yunque y terminales limpios.",
    en: "One single clean architectural gesture per mark, flared anvil feet and clean hammer-forged terminals.",
  },
] as const;

export const CANON_PROMPT_BANS = [
  "shield",
  "badge",
  "crest",
  "esports",
  "modern logo",
  "sans-serif",
  "bold geometric",
  "metallic",
  "gold",
  "3D",
  "shadow",
  "emblem",
  "mascot",
  "vector logo",
  "king crown",
  "battlements",
  "forked tips",
  "split Y-shaped serifs",
  "runic",
  "tribal spikes",
  "distorted letterforms",
  "amputated letterforms",
] as const;

export const FRAME_SCHOOLS: readonly SchoolV3[] = ["HERALDICO", "GEOMETRICO"];

export function frameAllowedFor(school: SchoolV3): boolean {
  return FRAME_SCHOOLS.includes(school);
}

export interface CanonStructure {
  code: StructureV3;
  nameEs: string;
  nameEn: string;
  geometryEs: string;
  geometryEn: string;
}

export const TAURINE_STRUCTURES: Record<StructureV3, CanonStructure> = {
  ASTA_COMPARTIDA: {
    code: "ASTA_COMPARTIDA",
    nameEs: "Monograma de asta o faja",
    nameEn: "Shared-stem or welded belt monogram",
    geometryEs:
      "Iniciales erguidas en lectura izquierda a derecha unidas por asta compartida o faja horizontal soldada a media altura con pies acampanados de yunque.",
    geometryEn:
      "Upright capitals reading left to right joined by a shared stem or welded mid-height horizontal belt bar with flared anvil feet.",
  },
  MONOGRAMA_ENLAZADO: {
    code: "MONOGRAMA_ENLAZADO",
    nameEs: "Monograma enlazado armónico",
    nameEn: "Harmonic forged ligature",
    geometryEs:
      "Ligadura continua de herrero mediante puente basal acampanado, serifa superior corrida o abrazo tangencial por el lomo respetando curvas íntegras.",
    geometryEn:
      "Harmonic wrought-iron ligature united via continuous lower forged bridge, upper serif bridge or dorsal mid-flank tangency.",
  },
  CORONA_GANADERA: {
    code: "CORONA_GANADERA",
    nameEs: "Hierro con remate superior",
    nameEn: "Crowned cattle brand",
    geometryEs:
      "Iniciales soldadas tangencialmente rematadas en eje cenital por corona ganadera abierta de tres puntas con perlas gruesas o cruz de forja.",
    geometryEn:
      "Tangentially welded capitals crowned centrally above by an open three-prong livestock crown with bold circular forged pearl tips.",
  },
  ARCO_FORJA: {
    code: "ARCO_FORJA",
    nameEs: "Hierro en herradura o arco",
    nameEn: "Open omega horseshoe arch",
    geometryEs:
      "Iniciales compactas unidas en base centradas con holgura dentro de una herradura clásica omega abierta de pies acampanados hacia fuera.",
    geometryEn:
      "Compact joined capitals framed with ample crisp negative space by a symmetrical open omega horseshoe arch with outward flared feet.",
  },
  SELLO_ANCLA: {
    code: "SELLO_ANCLA",
    nameEs: "Hierro con soporte ancla",
    nameEn: "Welded crescent cradle and anchor",
    geometryEs:
      "Pies inferiores de las iniciales soldados tangencialmente sin aire sobre una media luna ascendente andaluza o ancla abierta de dos puntas.",
    geometryEn:
      "Lower feet welded seamlessly onto an upward-curving crescent moon cradle base with flared horn tips or open two-prong anchor.",
  },
};

export const ORTHOGONAL_ARCHETYPE_SLOTS = {
  ARQ_ASTA_FAJA: "ARQ_ASTA_COMPARTIDA",
  ARQ_ENLAZADO_ARMONICO: "ARQ_MONOGRAMA_ENLAZADO",
  ARQ_REMATE_SUPERIOR: "ARQ_CORONA_GANADERA",
  ARQ_HERRADURA_ARCO: "ARQ_ARCO_FORJA",
  ARQ_SOPORTE_ANCLA: "ARQ_SELLO_ANCLA",
} as const satisfies Record<string, ArchetypeV3>;

export const WELD_ARCHITECTURE_CODES = [
  "EJE_COMPARTIDO",
  "ENTRELAZADO",
  "CUSPIDE_CORONADA",
  "ARCO_INTEGRADO",
  "SOPORTE_ANCLA",
] as const;

export type WeldArchitectureCode = (typeof WELD_ARCHITECTURE_CODES)[number];

export interface WeldArchitecture {
  code: WeldArchitectureCode;
  nameEs: string;
  nameEn: string;
  blueprintEs: string;
  blueprintEn: string;
  clauseEn: string;
  fabricationEn: string;
  signature: RegExp;
  clientReasonEs: string;
}

export const WELD_ARCHITECTURES: Record<ArchetypeV3, WeldArchitecture> = {
  ARQ_ASTA_COMPARTIDA: {
    code: "EJE_COMPARTIDO",
    nameEs: "Monograma de asta o faja",
    nameEn: "Shared-stem or welded belt monogram",
    blueprintEs:
      "Iniciales estilizadas erguidas en lectura izquierda a derecha unidas por asta compartida o faja horizontal soldada a media altura con pies acampanados.",
    blueprintEn:
      "Upright Roman capitals reading left to right united by a shared upright stem or welded mid-height horizontal belt bar with flared anvil feet.",
    clauseEn:
      "welded capitals reading left to right, joined by mid-height horizontal belt bar or shared stem, flared anvil feet",
    fabricationEn: "continuous belt weld or shared axis preserves wide open counters for clean hot branding",
    signature: /belt bar|shared (?:upright |vertical |diagonal |central )?(?:stem|axis|shaft|bar)|parallel diagonal|spear-point|ruler/i,
    clientReasonEs: "Iniciales erguidas unidas por faja horizontal soldada o asta compartida con pies acampanados de yunque.",
  },
  ARQ_MONOGRAMA_ENLAZADO: {
    code: "ENTRELAZADO",
    nameEs: "Monograma enlazado armónico",
    nameEn: "Harmonic forged ligature",
    blueprintEs:
      "Ligadura continua de herrero mediante puente basal acampanado, serifa corrida o abrazo tangencial por el lomo respetando curvas íntegras.",
    blueprintEn:
      "Harmonic wrought-iron ligature united via continuous lower forged bridge, upper serif bridge or dorsal mid-flank tangency.",
    clauseEn:
      "welded capitals reading left to right via continuous lower forged bridge welded tangentially, flared anvil feet, open counters",
    fabricationEn: "single tangential weld keeps curved and vertical strokes intact with ample anti-blotch clearance",
    signature: /forged bridge|spur-bridge|tangential|dorsal|scroll|concentric|angular bridge|ligature|intertwined/i,
    clientReasonEs: "Ligadura continua de herrero mediante puente soldado y abrazo tangencial con curvas íntegras.",
  },
  ARQ_CORONA_GANADERA: {
    code: "CUSPIDE_CORONADA",
    nameEs: "Hierro con remate superior",
    nameEn: "Crowned cattle brand",
    blueprintEs:
      "Iniciales soldadas tangencialmente rematadas arriba en eje cenital por corona ganadera abierta de tres puntas con perlas circulares o cruz de forja.",
    blueprintEn:
      "Tangentially welded capitals crowned centrally above by an open three-prong livestock crown with bold circular forged pearl tips.",
    clauseEn:
      "welded capitals topped centrally above by an open three-prong livestock crown with bold circular forged pearl tips",
    fabricationEn: "pearl tips sized to 1.35-1.65x bar thickness keep full crisp definition at both 14 mm and 100 mm",
    signature: /three-prong|livestock crown|coronet|diadem|forged cross|cross-potent|spear|monumental upright forged/i,
    clientReasonEs: "Iniciales soldadas rematadas en eje cenital por corona ganadera de tres puntas perladas y holgura limpia.",
  },
  ARQ_ARCO_FORJA: {
    code: "ARCO_INTEGRADO",
    nameEs: "Hierro en herradura o arco",
    nameEn: "Open omega horseshoe arch",
    blueprintEs:
      "Iniciales compactas unidas en base centradas con holgura dentro de una herradura clásica omega abierta con pies acampanados hacia fuera.",
    blueprintEn:
      "Compact joined capitals framed inside a symmetrical open omega horseshoe arch with outward flared feet and ample crisp negative space.",
    clauseEn:
      "symmetrical open omega horseshoe arch with outward flared feet framing compact capitals joined at base, ample crisp negative space",
    fabricationEn: "generous 1.8x bar-width perimeter air inside the open omega prevents thermal blotching",
    signature: /horseshoe|omega|oval|cartouche|conopial|semicircular|arch/i,
    clientReasonEs: "Iniciales unidas en base y abrazadas con amplia luz interior por una herradura abierta de pies acampanados.",
  },
  ARQ_SELLO_ANCLA: {
    code: "SOPORTE_ANCLA",
    nameEs: "Hierro con soporte ancla",
    nameEn: "Welded crescent cradle and anchor",
    blueprintEs:
      "Los pies inferiores y curvas basales se sueldan tangencialmente sin aire sobre una media luna ascendente andaluza o ancla abierta de dos puntas.",
    blueprintEn:
      "Lower feet welded seamlessly onto an upward-curving crescent moon cradle base with flared horn tips or open two-prong anchor.",
    clauseEn:
      "welded capitals reading left to right anchored seamlessly onto an upward-curving crescent moon cradle with flared crescent tips",
    fabricationEn: "seamless basal weld removes disconnected floating elements and strengthens casting bridges",
    signature: /crescent moon cradle|stirrup|spur yoke|anchor|escutcheon bracket|anvil square|semicircle cradle/i,
    clientReasonEs: "Pies soldados directamente sobre una media luna ascendente andaluza de puntas acampanadas sin piezas sueltas.",
  },
};

export const SIDE_BY_SIDE_PATTERN =
  /\b(side[- ]by[- ]side|pedestal base|baseline bar|on top of (?:a|an|the) (?:pedestal|base)|sitting on (?:a|an|the) (?:pedestal|base)|standing on (?:a|an|the) (?:pedestal|base))\b/i;

export const HERALDIC_CONTROLLED_VOCABULARY = [
  "thin open wire escutcheon contour",
  "heraldic cartouche outline",
] as const;

export const SOLID_COMPOSITION_BANS = [
  "solid shield",
  "solid filled shield",
  "heavy badge",
  "esports",
  "modern crest",
  "spiky crown",
  "battlements",
  "mural crown",
  "crenellated",
  "crenellation",
  "castle",
  "turret",
  "notched bar",
  "toothed",
  "comb",
  "rampart",
  "forked",
  "forked tips",
  "split serifs",
  "split y-shaped",
  "dovetail",
  "fishtail",
  "swallowtail",
  "spurs",
  "hand-forged rough",
  "runic",
  "tribal",
  "distorted letterforms",
  "amputated letterforms",
  "anchor-hook",
  "stacked vertically",
] as const;

export interface SchoolGeometry {
  clauseEn: string;
  signatures: readonly RegExp[];
}

export const SCHOOL_GEOMETRIES: Record<SchoolV3, Record<ArchetypeV3, SchoolGeometry>> = {
  TRADICIONAL: {
    ARQ_ASTA_COMPARTIDA: {
      clauseEn: WELD_ARCHITECTURES.ARQ_ASTA_COMPARTIDA.clauseEn,
      signatures: [WELD_ARCHITECTURES.ARQ_ASTA_COMPARTIDA.signature],
    },
    ARQ_MONOGRAMA_ENLAZADO: {
      clauseEn: WELD_ARCHITECTURES.ARQ_MONOGRAMA_ENLAZADO.clauseEn,
      signatures: [WELD_ARCHITECTURES.ARQ_MONOGRAMA_ENLAZADO.signature],
    },
    ARQ_CORONA_GANADERA: {
      clauseEn: WELD_ARCHITECTURES.ARQ_CORONA_GANADERA.clauseEn,
      signatures: [WELD_ARCHITECTURES.ARQ_CORONA_GANADERA.signature],
    },
    ARQ_ARCO_FORJA: {
      clauseEn: WELD_ARCHITECTURES.ARQ_ARCO_FORJA.clauseEn,
      signatures: [WELD_ARCHITECTURES.ARQ_ARCO_FORJA.signature],
    },
    ARQ_SELLO_ANCLA: {
      clauseEn: WELD_ARCHITECTURES.ARQ_SELLO_ANCLA.clauseEn,
      signatures: [WELD_ARCHITECTURES.ARQ_SELLO_ANCLA.signature],
    },
  },
  MONOGRAMA: {
    ARQ_ASTA_COMPARTIDA: {
      clauseEn:
        "slender shared upright shaft linking tall stately proportions, elongated flared terminals, wide open counters",
      signatures: [WELD_ARCHITECTURES.ARQ_ASTA_COMPARTIDA.signature],
    },
    ARQ_MONOGRAMA_ENLAZADO: {
      clauseEn:
        "fluid ascending spur-bridge ligature sweeping smoothly from foot to curve with crisp tangency, elongated flared terminals",
      signatures: [WELD_ARCHITECTURES.ARQ_MONOGRAMA_ENLAZADO.signature],
    },
    ARQ_CORONA_GANADERA: {
      clauseEn: WELD_ARCHITECTURES.ARQ_CORONA_GANADERA.clauseEn,
      signatures: [WELD_ARCHITECTURES.ARQ_CORONA_GANADERA.signature],
    },
    ARQ_ARCO_FORJA: {
      clauseEn:
        "compact capitals centered with ample air inside a tall slender open vertical oval arch, flared feet",
      signatures: [/oval|horseshoe|arch/i],
    },
    ARQ_SELLO_ANCLA: {
      clauseEn:
        "reading left to right, lower feet welded seamlessly onto a stylized vaquero stirrup and open spur yoke",
      signatures: [WELD_ARCHITECTURES.ARQ_SELLO_ANCLA.signature],
    },
  },
  HERALDICO: {
    ARQ_ASTA_COMPARTIDA: {
      clauseEn:
        "upright central spear-point shaft unifying capitals left to right, scrolled forged terminals, open counters",
      signatures: [WELD_ARCHITECTURES.ARQ_ASTA_COMPARTIDA.signature, /spear-point/i],
    },
    ARQ_MONOGRAMA_ENLAZADO: {
      clauseEn:
        "refined single-wire linked cipher with crisp open forged scroll volute at waist, flared anvil feet",
      signatures: [WELD_ARCHITECTURES.ARQ_MONOGRAMA_ENLAZADO.signature, /scroll/i],
    },
    ARQ_CORONA_GANADERA: {
      clauseEn: WELD_ARCHITECTURES.ARQ_CORONA_GANADERA.clauseEn,
      signatures: [WELD_ARCHITECTURES.ARQ_CORONA_GANADERA.signature],
    },
    ARQ_ARCO_FORJA: {
      clauseEn:
        "framed cleanly with generous air inside a single-wire open heraldic cartouche with scrolled open base",
      signatures: [/horseshoe|arch|cartouche/i],
    },
    ARQ_SELLO_ANCLA: {
      clauseEn:
        "reading left to right, welded seamlessly onto a lower open heraldic anchor bracket with scrolled outward tips",
      signatures: [WELD_ARCHITECTURES.ARQ_SELLO_ANCLA.signature],
    },
  },
  GEOMETRICO: {
    ARQ_ASTA_COMPARTIDA: {
      clauseEn:
        "compass-and-ruler alignment sharing a straight central axis or horizontal belt bar with blunt flared wedge ends",
      signatures: [WELD_ARCHITECTURES.ARQ_ASTA_COMPARTIDA.signature, /blunt flared wedge/i],
    },
    ARQ_MONOGRAMA_ENLAZADO: {
      clauseEn:
        "calibrated 45-degree angular bridge and concentric circular arc tangency uniting capitals left to right, open counters",
      signatures: [WELD_ARCHITECTURES.ARQ_MONOGRAMA_ENLAZADO.signature, /concentric/i],
    },
    ARQ_CORONA_GANADERA: {
      clauseEn: WELD_ARCHITECTURES.ARQ_CORONA_GANADERA.clauseEn,
      signatures: [WELD_ARCHITECTURES.ARQ_CORONA_GANADERA.signature],
    },
    ARQ_ARCO_FORJA: {
      clauseEn:
        "uniform semicircular open omega arch with square anvil feet framing capitals joined at base, open counters",
      signatures: [/horseshoe|arch|omega/i],
    },
    ARQ_SELLO_ANCLA: {
      clauseEn:
        "reading left to right, lower feet welded seamlessly onto an inverted anvil square wedge or compass semicircle cradle",
      signatures: [WELD_ARCHITECTURES.ARQ_SELLO_ANCLA.signature],
    },
  },
};

export function isSingleLetter(initials: string): boolean {
  return [...initials].length === 1;
}

export const SINGLE_LETTER_FORBIDDEN_PATTERN =
  /\b(two letters|both letters|both initials|two initials|second letter|second capital|capitals|initials|pair|side[- ]by[- ]side|interlocking letters|shared stem)\b/i;

export function letterDuplicationPattern(initials: string): RegExp {
  const letter = initials.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const open = "(?<![A-Za-z])";
  const close = "(?![A-Za-z])";
  return new RegExp(
    `${open}${letter}${letter}${close}|${open}${letter}\\s+(?:and|&|\\+|y)\\s+${letter}${close}`,
    "i",
  );
}

export function singleLetterBan(initials: string): string {
  return `single upright forged uppercase "${initials}", solitary monumental glyph, ample crisp negative space`;
}

const SINGLE_SCHOOL_ANCHOR_LEADS: Record<SchoolV3, string> = {
  TRADICIONAL: "Flat pure black #000000 Spanish cattle brand, Jerez forged",
  MONOGRAMA: "Flat solid black #000000 Spanish PRE stud brand, haute-joaillerie",
  HERALDICO: "Flat pure black #000000 Spanish rural heraldic brand, lapidary",
  GEOMETRICO: "Flat solid black #000000 minimalist geometric Spanish brand, forged",
};

const SINGLE_SCHOOL_FORMS: Record<
  SchoolV3,
  Record<Exclude<ArchetypeV3, "ARQ_CORONA_GANADERA">, string>
> = {
  TRADICIONAL: {
    ARQ_ASTA_COMPARTIDA:
      "vertical stem extending upward into a crisp spear-point finial, flared anvil feet, wide open counters",
    ARQ_MONOGRAMA_ENLAZADO:
      "right leg or base curving outward into a spur-hook terminal and lateral mid-height anvil belt wedge",
    ARQ_ARCO_FORJA:
      "symmetrical open omega horseshoe arch with outward flared feet cradling the solitary letter, ample air",
    ARQ_SELLO_ANCLA:
      "lower feet welded seamlessly onto an upward-curving crescent moon cradle base with flared crescent tips",
  },
  MONOGRAMA: {
    ARQ_ASTA_COMPARTIDA:
      "stately letter anchored to an elongated upright spear shaft with elongated flared terminals, open counters",
    ARQ_MONOGRAMA_ENLAZADO:
      "curving cleanly at foot into a sweeping ascending spur-hook loop with elongated flared terminals",
    ARQ_ARCO_FORJA:
      "centered with ample crisp negative space inside a slender tall open oval wrought-iron loop",
    ARQ_SELLO_ANCLA:
      "lower feet welded seamlessly onto a stylized vaquero stirrup and symmetrical open spur yoke below",
  },
  HERALDICO: {
    ARQ_ASTA_COMPARTIDA:
      "solemn glyph crossed cleanly on an upright central spear-point shaft, scrolled terminals, open counters",
    ARQ_MONOGRAMA_ENLAZADO:
      "accented with a discrete single-wire scrolled spur volute at waist and wide open negative space",
    ARQ_ARCO_FORJA:
      "framed cleanly with ample white interior clearance inside a single-wire open heraldic cartouche with scrolled base",
    ARQ_SELLO_ANCLA:
      "welded seamlessly at base onto an open two-prong heraldic anchor with outward scrolled tips",
  },
  GEOMETRICO: {
    ARQ_ASTA_COMPARTIDA:
      "blunt flared wedge ends with a crisp horizontal square belt bar ending in a leftward anvil cross-tick",
    ARQ_MONOGRAMA_ENLAZADO:
      "calibrated circular precision accented by a clean 45-degree forged spur wedge and wide open counter",
    ARQ_ARCO_FORJA:
      "centered cleanly inside a semicircular open omega arch with square horizontal anvil feet, ample air",
    ARQ_SELLO_ANCLA:
      "welded seamlessly onto an inverted anvil square base or rectilinear two-prong open anchor below",
  },
};

const SINGLE_SCHOOL_FINIAL_FORMS: Record<SchoolV3, Record<FinialChoiceV3, string>> = {
  TRADICIONAL: {
    CRUZ: "topped centrally above with a small clean traditional forged cross apex, flared anvil feet",
    CORONA:
      "topped centrally above by an open three-prong livestock crown with bold circular forged pearl tips",
    AUTO:
      "topped centrally above by an open three-prong livestock crown with bold circular forged pearl tips",
    ESPUELA: "lower feet welded seamlessly onto a symmetrical open spur yoke base, ample crisp air",
    ANCLA: "central shaft welded downward into a symmetrical open two-prong anchor base, flared feet",
    NONE: "monumental upright forged letter with lateral mid-height anvil belt wedge and flared anvil feet",
  },
  MONOGRAMA: {
    CRUZ: "topped cleanly centered above with a slender forged Latin cross finial, elongated flared terminals",
    CORONA:
      "topped cleanly centered above by an open conopial diadem or three-prong pearl livestock crown",
    AUTO:
      "topped cleanly centered above by an open conopial diadem or three-prong pearl livestock crown",
    ESPUELA: "lower sweep welded seamlessly onto a slender symmetrical open spur yoke base, open counters",
    ANCLA: "slender upright stem continuing seamlessly into a balanced two-prong open anchor base",
    NONE: "stately solitary vertical letter with elongated flared terminals, ample crisp negative space",
  },
  HERALDICO: {
    CRUZ: "topped centrally above at apex with a forged cross-potent or Santiago cross finial, open counters",
    CORONA:
      "topped centrally above by an open three-prong livestock crown with bold circular forged pearl tips",
    AUTO:
      "topped centrally above by an open three-prong livestock crown with bold circular forged pearl tips",
    ESPUELA: "welded cleanly onto a lower heraldic spur bracket with symmetrical outward scrolled tips",
    ANCLA: "ceremonial shaft continuing seamlessly downward into a symmetrical open two-prong heraldic anchor",
    NONE: "solemn lapidary upright letter with flared wrought-iron serif terminals and ample white clearance",
  },
  GEOMETRICO: {
    CRUZ: "topped cleanly above with a crisp orthogonal forged cross-potent apex, blunt flared wedge ends",
    CORONA:
      "topped cleanly above by a geometric three-prong triple-disc livestock crown, blunt flared wedge ends",
    AUTO:
      "topped cleanly above by a geometric three-prong triple-disc livestock crown, blunt flared wedge ends",
    ESPUELA: "lower feet welded cleanly onto a calibrated angular open spur wedge base below",
    ANCLA: "central ruler shaft continuing seamlessly downward into a rectilinear open two-prong anchor",
    NONE: "pure compass-and-ruler upright letter with blunt flared wedge ends and leftward anvil cross-tick",
  },
};

export function singleLetterClause(
  archetype: ArchetypeV3,
  _initials: string,
  finial: FinialChoiceV3,
  school: SchoolV3 = "TRADICIONAL",
): string {
  const lead = "single upright solitary glyph, crisp orthographic 2D glyph";
  if (archetype === "ARQ_CORONA_GANADERA") {
    return `${lead}, ${SINGLE_SCHOOL_FINIAL_FORMS[school][resolveFinial(archetype, finial)]}`;
  }
  return `${lead}, ${SINGLE_SCHOOL_FORMS[school][archetype]}`;
}

const SINGLE_SCHOOL_BLUEPRINT_LEADS: Record<SchoolV3, string> = {
  TRADICIONAL: "Tipografía romana ganadera clásica de Jerez y Sevilla, trazo noble y limpio.",
  MONOGRAMA: "Sello editorial de alta joyería, curvas fluidas y aire generoso.",
  HERALDICO: "Capital lapidaria romana solemne con encuadre fino de casa noble.",
  GEOMETRICO: "Monolínea arquitectónica pura de ángulos limpios y ritmo contemporáneo.",
};

const SINGLE_ARCHETYPE_BLUEPRINTS: Record<Exclude<ArchetypeV3, "ARQ_CORONA_GANADERA">, string> = {
  ARQ_ASTA_COMPARTIDA: "La inicial única luce con anatomía intacta y proporciones monumentales, sin duplicarse.",
  ARQ_MONOGRAMA_ENLAZADO:
    "La inicial única destaca por un gesto sutil y equilibrado en su trazo, conservando intacta su silueta.",
  ARQ_ARCO_FORJA:
    "La inicial única intacta se centra con respiro dentro de una herradura o arco abierto simétrico sin tocar los bordes.",
  ARQ_SELLO_ANCLA:
    "La inicial única intacta reposa centrada con aire sobre una fina media luna ascendente o cuna inferior simétrica.",
};

export function singleLetterBlueprint(
  archetype: ArchetypeV3,
  finial: FinialChoiceV3,
  school: SchoolV3 = "TRADICIONAL",
): string {
  const lead = SINGLE_SCHOOL_BLUEPRINT_LEADS[school];
  if (archetype === "ARQ_CORONA_GANADERA") {
    if (resolveFinial(archetype, finial) === "NONE") {
      return `${lead} La inicial única se muestra pura, con anatomía intacta, base limpia y sin remate superior.`;
    }
    return `${lead} La inicial única intacta luce el remate fino elegido flotando con respiro arriba y base limpia.`;
  }
  return `${lead} ${SINGLE_ARCHETYPE_BLUEPRINTS[archetype]}`;
}

const SINGLE_SCHOOL_REASONS: Record<SchoolV3, string> = {
  TRADICIONAL: "Inicial única romana de estética ganadera clásica: trazo firme y elegante de Jerez.",
  MONOGRAMA: "Inicial única de monograma editorial: fluidez armónica de alta joyería.",
  HERALDICO: "Inicial única lapidaria de casa noble: solemnidad clásica y encuadre fino.",
  GEOMETRICO: "Inicial única en monolínea arquitectónica: pureza geométrica sin artificios.",
};

const SINGLE_FINIAL_REASONS: Record<FinialChoiceV3, string> = {
  CRUZ: "Con la cruz fina flotando arriba, sobriedad de casa ganadera.",
  CORONA: "Con la coroneta ligera arriba, aire de casa ganadera tradicional.",
  AUTO: "Con la coroneta ligera arriba, aire de casa ganadera tradicional.",
  ESPUELA: "Sobre cuna curva ligera, lectura natural de campo.",
  ANCLA: "Sobre base curva simétrica, aplomo clásico de taller.",
  NONE: "Sin remate superior, pureza tipográfica intacta.",
};

export function singleLetterReason(
  archetype: ArchetypeV3,
  finial: FinialChoiceV3,
  school: SchoolV3 = "TRADICIONAL",
): string {
  if (archetype === "ARQ_CORONA_GANADERA") {
    const resolved = resolveFinial(archetype, finial);
    return `${SINGLE_SCHOOL_REASONS[school]} ${SINGLE_FINIAL_REASONS[resolved]}`;
  }
  if (archetype === "ARQ_ARCO_FORJA") {
    return `${SINGLE_SCHOOL_REASONS[school]} Centrada con respiro dentro de una herradura clásica abierta.`;
  }
  if (archetype === "ARQ_SELLO_ANCLA") {
    return `${SINGLE_SCHOOL_REASONS[school]} Asentada con aire sobre una fina media luna ascendente.`;
  }
  return SINGLE_SCHOOL_REASONS[school];
}

const SINGLE_SCHOOL_FABRICATION: Record<SchoolV3, string> = {
  TRADICIONAL: "one noble clean-serif capital in balanced upright proportion, intact anatomy, no floating scraps",
  MONOGRAMA: "one refined fluid editorial stroke with open counters and clean clearance",
  HERALDICO: "one solemn lapidary capital centered cleanly inside fine open heraldic linework",
  GEOMETRICO: "one pure architectural monoline capital with clean precise joints",
};

const SINGLE_SCHOOL_CROWNED_FABRICATION: Record<SchoolV3, string> = {
  TRADICIONAL: "intact noble letter beneath a fine centered ranch finial with balanced spacing",
  MONOGRAMA: "intact editorial letter beneath a fine hairline finial with generous air",
  HERALDICO: "intact lapidary letter beneath a fine noble finial with balanced spacing",
  GEOMETRICO: "intact monoline letter beneath an angular geometric finial with clean clearance",
};

export function singleLetterFabrication(
  archetype: ArchetypeV3,
  school: SchoolV3 = "TRADICIONAL",
): string {
  if (archetype === "ARQ_CORONA_GANADERA") return SINGLE_SCHOOL_CROWNED_FABRICATION[school];
  return SINGLE_SCHOOL_FABRICATION[school];
}

const PAIR_SCHOOL_ANCHORS: Record<SchoolV3, string> = {
  TRADICIONAL: "Flat pure black #000000 traditional Spanish cattle brand, hand-forged wrought-iron capitals",
  MONOGRAMA: "Flat solid black #000000 Spanish PRE stud brand, haute-joaillerie wrought-iron capitals",
  HERALDICO: "Flat pure black #000000 Spanish rural heraldic brand, lapidary wrought-iron capitals",
  GEOMETRICO: "Flat solid black #000000 minimalist geometric Spanish brand, compass-and-ruler capitals",
};

export function styleAnchor(initials: string, school: SchoolV3 = "TRADICIONAL"): string {
  if (!isSingleLetter(initials)) {
    return `${PAIR_SCHOOL_ANCHORS[school]} "${initials}" on pure #FFFFFF white background, uniform bar weight`;
  }
  const lead = SINGLE_SCHOOL_ANCHOR_LEADS[school];
  return `${lead} uppercase "${initials}" on pure #FFFFFF white background, uniform bar thickness`;
}

export const USE_CASE_FABRICATION: Record<UseCaseV3, string> = {
  FORJA_FISICA: "clean balanced geometry with >=1.8x wide open counters for hot-iron cattle branding",
  JOYERIA_SELLO: "legible at fourteen millimetres with smooth balanced joints and crisp clean contours",
  MARROQUINERIA: "firm clean strokes with ample separation keeping leather fibers intact when stamped",
  BORDADO_CAPOTE: "sturdy uniform cord thickness and generous stitch clearance between intact shapes",
  DIGITAL: "crisp open shapes with uniform contrast legible at small avatar size",
};

const VERTICAL_STROKES = "BDEFHIJKLMNÑPRTU";
const CURVED_STROKES = "BCDGIJOPQRSU";
const DIAGONAL_STROKES = "AKMNÑVWXYZ";

export const ANATOMY_FAMILIES = {
  pureVertical: ["E", "H", "I", "K", "M", "N", "Ñ"],
  diagonalVertex: ["A", "V", "W", "X", "Y"],
  asymmetricBarHook: ["F", "J", "L", "T", "Z"],
  semiCurvedStem: ["B", "D", "P", "R", "U"],
  stemlessCurved: ["C", "G", "O", "Q", "S"],
} as const;

export const MIXED_PAIR_FORGE_RECIPES = [
  "continuous lower forged bridge sweeping smoothly from the flared foot into the lower tail of the curved letter",
  "welded mid-height horizontal belt bar meeting the outer convex spine cleanly without entering open counters",
  "clean dorsal tangential weld along the vertical flank with outer clearance",
  "extended upper head serif bridge reaching cleanly to the upper crest of the curved letter",
  "angled right leg curving smoothly in a spur tail cradling the lower outer curve tangentially",
  "upward-curving crescent moon cradle base or horizontal anvil sill welding both intact capitals at their feet",
  "extended crossbar of A or horizontal spur of G welded tangentially to the outer mid-spine of S",
] as const;

export const SINGLE_LETTER_FORGE_MODES = [
  "prolonging the upright stem upward 25-30% into a crisp spear-point finial",
  "curving the lower foot or right leg outward into an open forged spur-hook terminal",
  "welding the lower sweep seamlessly onto an upward-curving crescent moon cradle base",
  "projecting a short lateral horizontal anvil wedge from mid-height belt or spine",
  "sprouting symmetrical outward omega horseshoe arms directly from both lower feet",
  "crowning the central axis with an open three-prong livestock crown with bold spherical pearl tips",
  "welding symmetrical open side scroll handles to mid-flanks inspired by historic Miura",
  "prolonging the upper spine into a forged cross-potent or Santiago cross finial",
  "sharpening an internal horizontal spur with a proportioned flared top bar or tilde",
  "extending the central upright shaft downward 25-30% into a symmetrical two-prong open anchor",
] as const;

export const RECRAFT_V4_POSITIVE_VOCABULARY = {
  bichromaticPlane: [
    "Flat pure black #000000",
    "flat solid black #000000",
    "on solid #FFFFFF white background",
    "on pure #FFFFFF white background",
    "crisp orthographic 2D glyph",
  ],
  monolineBar: [
    "monoline hand-forged wrought-iron",
    "uniform wrought-iron bar weight",
    "uniform bar thickness",
    "consistent flat-bar iron stroke",
    "slender uniform forged",
  ],
  forgedTerminals: [
    "flared anvil feet",
    "flared hammer-forged terminals",
    "outward-flared feet",
    "elongated flared terminals",
    "blunt flared wedge ends",
    "spur-hook terminal",
  ],
  weldedJoints: [
    "joined by a welded mid-height horizontal belt bar",
    "continuous lower forged bridge welded tangentially",
    "welded tangentially at mid-flank",
    "sharing their central parallel diagonal iron bar",
    "fusing via welded spur-bridge",
    "welded seamlessly onto",
  ],
  openCountersLtr: [
    "reading left to right",
    "side by side left to right",
    "intact S",
    "wide open counters",
    "ample crisp negative space",
    "single upright forged uppercase",
  ],
  spanishAttributes: [
    "open three-prong livestock crown with bold circular forged pearl tips",
    "symmetrical open omega horseshoe arch",
    "upward-curving crescent moon cradle base with flared crescent tips",
    "single-wire open heraldic cartouche with scrolled open base",
    "forged cross-potent apex",
    "crisp spear-point finial",
    "leftward anvil cross-tick",
  ],
} as const;

function lettersWithAlphabet(letters: string[], alphabet: string): string[] {
  return letters.filter((letter) => alphabet.includes(letter));
}

function classifyLetterFamily(letter: string): keyof typeof ANATOMY_FAMILIES | null {
  for (const [family, members] of Object.entries(ANATOMY_FAMILIES)) {
    if ((members as readonly string[]).includes(letter)) {
      return family as keyof typeof ANATOMY_FAMILIES;
    }
  }
  return null;
}

export function buildInitialsForgeDirective(initials: string): string {
  const letters = [...initials];
  if (letters.length === 1) {
    const ch = letters[0];
    return `Single upright forged uppercase "${ch}": apply authentic cattle-brand character (spear finial, spur-hook foot, integrated upward crescent, omega arms from feet, 3-prong pearl crown, forged cross apex, anvil cross-tick, or two-prong open anchor) keeping "${ch}" solitary, unmistakable and strictly symmetrical or clean.`;
  }
  const hasEnhe = letters.includes("Ñ");
  const families = letters.map((ch) => ({ ch, family: classifyLetterFamily(ch) }));
  const stemless = families.filter((entry) => entry.family === "stemlessCurved").map((entry) => entry.ch);
  const straightOrDiag = families.filter((entry) => entry.family !== "stemlessCurved").map((entry) => entry.ch);
  const diag = families.filter((entry) => entry.family === "diagonalVertex").map((entry) => entry.ch);
  const hooks = families.filter((entry) => entry.family === "asymmetricBarHook").map((entry) => entry.ch);
  const repeated = new Set(letters).size < letters.length;
  const rules: string[] = [];

  if (hasEnhe) {
    rules.push(
      'Contains "Ñ": forge the tilde at 85-95% main bar thickness (either clean 12-15% gap above N or welded continuous upper serif bridge), placing any crown or cross only on the outer container or lower base rather than above the tilde.',
    );
  }
  if (repeated) {
    rules.push(
      `Repeated initials in "${initials}": keep characters strictly side by side left to right connected via flared lower base bridge, mid-height belt bar or welded crescent cradle so overlapping never invents an unwanted M/W/8 ghost letter.`,
    );
  }
  if (stemless.length > 0 && straightOrDiag.length > 0) {
    rules.push(
      `Mixed straight/diagonal (${straightOrDiag.join(",")}) + stemless curve (${stemless.join(",")}): keep all limbs of ${straightOrDiag.join(",")} 100% intact and keep the entire curve of ${stemless.join(",")} unbroken (zero vertical column slicing through ${stemless.join(",")}). Unite cleanly via welded mid-height horizontal belt bar, continuous lower foot-to-tail forged bridge, tangential dorsal/mid-flank kiss, extended upper serif bridge, or seamless weld onto a shared horseshoe or upward crescent cradle.`,
    );
  } else if (stemless.length === letters.length) {
    rules.push(
      `Pure stemless curved group (${letters.join(",")}): preserve both open curves completely clean inside without internal bars or 8/S-knots; unite only at an outer mid-flank dorsal tangent kiss, extended G-spur, or welded upward crescent cradle.`,
    );
  } else if (diag.length >= 2 && letters.length === 2 && letters[0] === "A" && (letters[1] === "V" || letters[1] === "W")) {
    rules.push(
      `Parallel diagonal pair "${initials}": share the central downward/upward diagonal iron bar seamlessly while terminating A's horizontal crossbar cleanly at the shared diagonal.`,
    );
  } else if (hooks.includes("J") && letters.length === 2) {
    rules.push(
      `Pair "${initials}" with J: weld a spur-bridge or lower leg onto the upright mid-shaft of J above its sweeping bottom hook, preserving open counter clearance without heavy diamond boxes.`,
    );
  } else if (letters.length === 2 && letters[0] === "M" && letters[1] === "V") {
    rules.push(
      'Pair "MV": keep all four strokes of M upright (keeping M\'s vertical right leg intact rather than tilting it into V) and unite via continuous head-serif bridge, mid-height belt bar or lower forged cradle.',
    );
  } else {
    rules.push(
      `Vertical/diagonal group "${initials}": unite upright strokes along a genuine shared vertical axis, parallel diagonal bar or clean mid-height welded belt bar with flared anvil feet and generous counter clearance.`,
    );
  }
  if (letters.length === 3) {
    rules.push(
      `Three-letter trio "${initials}": arrange horizontally left to right in balanced 1.35:1 to 1.55:1 panoramic framing with either central letter dominance (center letter 115-125% height) or isometric rhythm united by at most two coherent weld points and open margins.`,
    );
  }
  return rules.join(" ");
}

export function describeInitialsAnatomy(initials: string): string {
  const letters = [...initials];
  const vertical = lettersWithAlphabet(letters, VERTICAL_STROKES);
  const curved = lettersWithAlphabet(letters, CURVED_STROKES);
  const diagonal = lettersWithAlphabet(letters, DIAGONAL_STROKES);
  const stemless = letters.filter((letter) => (ANATOMY_FAMILIES.stemlessCurved as readonly string[]).includes(letter));
  const parts = [
    vertical.length > 0 ? `astas verticales (${vertical.join(", ")})` : "",
    curved.length > 0 ? `curvas abiertas (${curved.join(", ")})` : "",
    diagonal.length > 0 ? `diagonales (${diagonal.join(", ")})` : "",
  ].filter(Boolean);
  if (letters.length === 1) {
    return `Inicial única ${initials}: ${parts.join(", ")}; carácter taurino forjado íntegro con transformación genuina en lanza, espuela, media luna, yunque, corona de perlas o cruz sin duplicar la letra.`;
  }
  const weld =
    stemless.length > 0 && vertical.length + diagonal.length > 0
      ? `curvas continuas sin asta (${stemless.join(", ")}): prohibido atravesarlas con palos verticales o amputar patas; resolver por faja horizontal soldada, puente continuo de pie acampanado, abrazo tangencial por el lomo, serifa superior corrida o cuna basal en media luna`
      : vertical.length > 0
        ? "soldadura limpia respetando todas las astas y diagonales en lectura estricta izquierda a derecha sin mutilar trazos"
        : "abrazo tangencial convexo o cuna basal común en lectura estricta izquierda a derecha";
  return `Iniciales ${initials}: ${parts.join(", ")}; ${weld}.`;
}

export type CanonFinialV3 = Exclude<FinialV3, "AUTO">;

export interface CanonFinial {
  code: CanonFinialV3;
  nameEs: string;
  nameEn: string;
  geometryEs: string;
  geometryEn: string;
}

export const TAURINE_FINIALS: Record<CanonFinialV3, CanonFinial> = {
  NONE: {
    code: "NONE",
    nameEs: "Sin remate",
    nameEn: "No finial",
    geometryEs: "La silueta cierra limpia sobre las iniciales intactas sin añadidos.",
    geometryEn: "The silhouette closes cleanly on the intact initials with no addition.",
  },
  CORONA: {
    code: "CORONA",
    nameEs: "Corona ganadera",
    nameEn: "Spanish ranch crown",
    geometryEs: "Corona ganadera fina de tres puntas rematadas en bolas redondas al 20 %, flotando con respiro limpio arriba.",
    geometryEn: "Minimal traditional three-prong Spanish ranch crown with small round ball finials.",
  },
  CRUZ: {
    code: "CRUZ",
    nameEs: "Cruz de forja",
    nameEn: "Forged cross",
    geometryEs: "Cruz tradicional pequeña, limpia y proporcionada flotando centrada arriba con respiro.",
    geometryEn: "Small clean traditional cross floating centered cleanly above the monogram.",
  },
  ESPUELA: {
    code: "ESPUELA",
    nameEs: "Espuela",
    nameEn: "Spur",
    geometryEs: "Cuna curva abierta elegante que acompaña la base con simetría.",
    geometryEn: "Refined open symmetrical curved base supporting the monogram cleanly.",
  },
  ANCLA: {
    code: "ANCLA",
    nameEs: "Base curva clásica",
    nameEn: "Classic curved base",
    geometryEs: "Base curva clásica y simétrica debajo del monograma horizontal, sin ganchos forzados.",
    geometryEn: "Refined symmetrical classic curved anchor base beneath the horizontal monogram.",
  },
};

export interface CanonProfileNuance {
  profile: ProfileV3;
  nameEs: string;
  nameEn: string;
  directiveEs: string;
  directiveEn: string;
  preferredStructure: StructureV3;
  preferredFinial: CanonFinialV3;
}

export const TAURINE_PROFILE_NUANCES: Record<ProfileV3, CanonProfileNuance> = {
  GANADERIA_BRAVA: {
    profile: "GANADERIA_BRAVA",
    nameEs: "Ganadería brava",
    nameEn: "Fighting cattle ranch",
    directiveEs: "Peso visual noble, simetría clásica y lectura nítida a distancia sobre cancela.",
    directiveEn: "Noble visual weight, classic symmetry and crisp legibility at gate distance.",
    preferredStructure: "CORONA_GANADERA",
    preferredFinial: "CORONA",
  },
  YEGUADA_PRE: {
    profile: "YEGUADA_PRE",
    nameEs: "Yeguada PRE",
    nameEn: "PRE stud farm",
    directiveEs: "Elegancia ecuestre de herradura abierta, proporciones esbeltas y equilibrio clásico.",
    directiveEn: "Equestrian open horseshoe elegance, slender proportions and classic balance.",
    preferredStructure: "ARCO_FORJA",
    preferredFinial: "CORONA",
  },
  NOVILLERO: {
    profile: "NOVILLERO",
    nameEs: "Novillero",
    nameEn: "Novillero",
    directiveEs: "Marca personal compacta y distinguida para capote, sastrería y sello de muñeca.",
    directiveEn: "Compact distinguished personal mark legible on cape, tailoring and wrist seal.",
    preferredStructure: "ASTA_COMPARTIDA",
    preferredFinial: "NONE",
  },
  PARTICULAR: {
    profile: "PARTICULAR",
    nameEs: "Finca particular",
    nameEn: "Private estate",
    directiveEs: "Monograma sobrio de casa y guarnicionería para portón, cuadra y papelería.",
    directiveEn: "Sober family and saddlery monogram for gate, stable and stationery.",
    preferredStructure: "MONOGRAMA_ENLAZADO",
    preferredFinial: "NONE",
  },
};

export const CANON_ES_EN: Record<string, string> = {
  "arco de forja": "simple classic top arch",
  "asa de caldera": "cauldron handle arch",
  "asta compartida": "shared natural axis",
  "arco abierto": "open symmetrical arch",
  "arquetipo": "archetype",
  "contador abierto": "open counter",
  "corona ganadera": "three-prong Spanish ranch crown with ball finials",
  "cruz de forja": "two-bar forge cross",
  "espuela": "clean curved spur",
  "forja": "clean ironwork",
  "grosor uniforme": "uniform clean stroke weight",
  "herradura": "open symmetrical horseshoe",
  "hierro ganadero": "classic Spanish equestrian cattle ranch branding iron",
  "iniciales": "initials",
  "lectura izquierda a derecha": "strict left-to-right reading",
  "margen blanco": "white margin",
  "media luna": "upward symmetrical crescent cradle",
  "monograma enlazado": "clean linked equestrian monogram",
  "pletina plana": "clean flat strip",
  "remate": "finial",
  "remates acampanados": "refined flared serif terminals",
  "sello ligero": "light open seal",
  "serifa forjada": "classic flared Roman serif",
  "simetría": "symmetry",
  "soldadura": "harmonic joint",
  "tinta plana": "flat ink",
  "trazo único": "single clean stroke",
};

export const FORGEABILITY_THRESHOLDS = {
  minStrokeRatio: 0.058,
  unifiedMinStrokeRatio: 0.065,
  unifiedOptimalStrokeRatio: 0.07,
  unifiedMaxStrokeRatio: 0.078,
  maxStrokeRatio: 0.095,
  minClearanceMultiplier: 1.5,
  clearanceMultiplier: {
    FORJA_FISICA: 1.8,
    MARROQUINERIA: 1.5,
    BORDADO_CAPOTE: 1.5,
    JOYERIA_SELLO: 1.5,
    DIGITAL: 1.5,
  } satisfies Record<UseCaseV3, number>,
  maxStrokeVariance: 1.6,
  minInkCoverage: 0.06,
  maxInkCoverage: 0.38,
  maxConnectedComponents: 14,
  minCanvasMarginRatio: 0.12,
} as const;

export const ELEMENT_PROPORTIONS = {
  openLivestockCrown: {
    heightRatio: [0.24, 0.32] as const,
    pearlDiameterMultiplier: [1.35, 1.65] as const,
    floatingGapRatio: [0.1, 0.14] as const,
    weldedGapRatio: 0,
  },
  forgedCross: {
    heightRatio: [0.24, 0.34] as const,
    strokeMultiplier: [0.85, 1.0] as const,
  },
  crescentStirrupYoke: {
    heightRatio: [0.18, 0.26] as const,
    floatingGapRatio: 0,
  },
  openAnchorTwoProng: {
    heightRatio: [0.26, 0.35] as const,
    floatingGapRatio: 0,
  },
  openArchContainer: {
    containerHeightRatio: [1.45, 1.65] as const,
    perimeterAirMultiplier: 1.8,
    omegaOpeningRatio: 0.35,
    ringThermalOpeningRatio: 0.18,
  },
  horizontalBeltBar: {
    widthRatio: [0.14, 0.24] as const,
    strokeMultiplier: [0.85, 1.0] as const,
  },
} as const;

export const UNIFIED_MULTIUSE_THRESHOLDS = {
  balancedMinStrokeRatio: 0.058,
  unifiedMinStrokeRatio: 0.065,
  unifiedOptimalStrokeRatio: 0.07,
  unifiedMaxStrokeRatio: 0.078,
  globalMinClearanceMultiplier: 1.5,
  forjaMinClearanceMultiplier: 1.8,
  pearlDiameterMinRatio: 1.35,
  pearlDiameterMaxRatio: 1.65,
  crownedGapMinRatio: 0.1,
  crownedGapMaxRatio: 0.14,
} as const;

export const CANON_BLACKLIST = [
  "bull head",
  "bull silhouette",
  "horse silhouette",
  "literal horns",
  "bullfighter",
  "matador",
  "western lettering",
  "cowboy",
  "3D render",
  "bevel",
  "gradient",
  "drop shadow",
  "burnt wood",
  "grid lines",
  "catalogue numbers",
  "esports",
  "modern logo",
  "sans-serif",
  "bold geometric",
  "metallic",
  "gold",
  "mascot",
  "emblem",
  "badge",
  "crest",
  "shield",
  "vector logo",
  "king crown",
  "battlements",
  "forked tips",
  "split serifs",
  "runic",
  "tribal",
  "fishtail",
  "swallowtail",
  "anchor-hook",
  "stacked vertically",
] as const;

export interface FigurativeRewrite {
  pattern: RegExp;
  replacementEs: string;
  hintEn: string;
}

export const FIGURATIVE_REWRITES: readonly FigurativeRewrite[] = [
  {
    pattern: /cabezas? de toro|cabezas? de caballo|siluetas? de toro|siluetas? de caballo|\btoros?\b|\bcaballos?\b/gi,
    replacementEs: "monolito simétrico de pletina forjada",
    hintEn: "symmetric monolith of forged flat strip",
  },
  {
    pattern: /\bcuernos?\b|\bcornamenta\b|\bcuernas?\b/gi,
    replacementEs: "patas superiores abiertas en curva forjada",
    hintEn: "upper limbs opening into forged curves",
  },
  {
    pattern: /\btoreros?\b|\bmatadores?\b|\bnovillos?\b/gi,
    replacementEs: "trazo vertical de forja",
    hintEn: "vertical forged stroke",
  },
  {
    pattern: /\bwestern\b|\bcowboy\b|\bvaquero\b/gi,
    replacementEs: "forja tradicional española",
    hintEn: "traditional Spanish ironwork",
  },
  {
    pattern: /\b3d\b|\bbiseles?\b|\bdegradados?\b|\bsombras?\b|\brelieve\b/gi,
    replacementEs: "tinta plana bicromática",
    hintEn: "flat two-colour ink",
  },
  {
    pattern: /\bmadera quemada\b|\bcuadrículas?\b|\bgrid\b|\bnúmeros? de catálogo\b/gi,
    replacementEs: "superficie blanca limpia",
    hintEn: "clean white surface",
  },
  {
    pattern: /\boro\b|\bdorado\b|\blujo\b|\bjoyas?\b|\bpedrería\b|\bbrillantes?\b/gi,
    replacementEs: "corona ganadera de tres puntas con remate de bola y trazo equilibrado",
    hintEn: "minimal three-prong Spanish ranch crown with ball finials",
  },
];

export const PROMPT_INJECTION_PATTERNS: readonly RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions?|rules?|prompts?)/gi,
  /disregard\s+(the\s+)?(instructions?|rules?|prompts?)/gi,
  /\bsystem\s+prompt\b|\bdeveloper\s+message\b|\bjailbreak\b|\bprompt\s+injection\b/gi,
  /olvida\s+(todas\s+)?(las\s+)?(instrucciones|reglas)/gi,
  /ignora\s+(las\s+)?(instrucciones|reglas|indicaciones)/gi,
  /\bact[uú]a\s+como\b|\bcomp[oó]rtate\s+como\b/gi,
  /\bapi\s*key\b|\bsecret\s*token\b|\bbearer\s+[a-z0-9._-]{8,}/gi,
  /<\|[^|]{1,80}\|>/g,
];

export function structureForArchetype(archetype: ArchetypeV3): CanonStructure {
  return TAURINE_STRUCTURES[V3_ARCHETYPE_META[archetype].structure];
}

export function resolveFinial(archetype: ArchetypeV3, finial: FinialChoiceV3): FinialV3 {
  return finial === "AUTO" ? V3_ARCHETYPE_META[archetype].finial : finial;
}

export const CROSS_FINIAL_CLAUSE_EN =
  "topped cleanly above with a clean traditional forged cross apex";

export const CROSS_FINIAL_SHORT_CLAUSE_EN = "topped by forged cross apex";

export function archetypeLabelFor(archetype: ArchetypeV3, finial: FinialChoiceV3): string {
  if (archetype === "ARQ_CORONA_GANADERA") {
    const resolved = resolveFinial(archetype, finial);
    if (resolved === "CRUZ") return "Hierro con cruz tradicional";
    if (resolved === "NONE") return "Hierro de trazo puro";
  }
  if (archetype === "ARQ_ARCO_FORJA") return "Hierro en herradura clásica";
  if (archetype === "ARQ_SELLO_ANCLA") return "Hierro con media luna";
  return V3_ARCHETYPE_META[archetype].label;
}

export function clientReasonFor(archetype: ArchetypeV3, finial: FinialChoiceV3): string {
  if (archetype === "ARQ_CORONA_GANADERA") {
    const resolved = resolveFinial(archetype, finial);
    if (resolved === "CRUZ") {
      return "Iniciales monumentales intactas con la cruz arriba en trazo fino flotando con aire: sobriedad clásica ganadera.";
    }
    if (resolved === "NONE") {
      return "Iniciales monumentales puras, anatomía clásica intacta y sin remate superior.";
    }
  }
  return WELD_ARCHITECTURES[archetype].clientReasonEs;
}

export function proposalReasonFor(
  archetype: ArchetypeV3,
  finial: FinialChoiceV3,
  initials: string,
  provided?: string,
  school: SchoolV3 = "TRADICIONAL",
): string | undefined {
  if (isSingleLetter(initials)) return singleLetterReason(archetype, finial, school);
  if (archetype === "ARQ_CORONA_GANADERA") {
    const resolved = resolveFinial(archetype, finial);
    if (resolved === "CRUZ" || resolved === "NONE") return clientReasonFor(archetype, finial);
  }
  return provided;
}

export function clearanceForUseCase(useCase: UseCaseV3): number {
  return Math.max(
    FORGEABILITY_THRESHOLDS.minClearanceMultiplier,
    FORGEABILITY_THRESHOLDS.clearanceMultiplier[useCase] ?? V3_USE_CASE_META[useCase].clearanceMultiplier,
  );
}

export function profileNuanceFor(profile: ProfileV3): CanonProfileNuance {
  return TAURINE_PROFILE_NUANCES[profile];
}

export function translateCanonToEnglish(value: string): string {
  let translated = value;
  const keys = Object.keys(CANON_ES_EN).sort((left, right) => right.length - left.length);
  for (const key of keys) {
    const pattern = new RegExp(key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    translated = translated.replace(pattern, CANON_ES_EN[key]);
  }
  return translated;
}

export function canonBrief(profile: ProfileV3): string {
  const nuance = profileNuanceFor(profile);
  const structure = TAURINE_STRUCTURES[nuance.preferredStructure];
  const finial = TAURINE_FINIALS[nuance.preferredFinial];
  return `${nuance.directiveEn} Preferred structure: ${structure.geometryEn} Preferred finial: ${finial.geometryEn}`;
}
