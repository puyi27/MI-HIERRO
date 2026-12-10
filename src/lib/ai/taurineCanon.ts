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
    en: "One single clean architectural gesture per mark, flared serif feet and clean forged terminals.",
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
  "hairline",
  "thin calligraphy",
  "fashion monogram",
  "wine label",
  "nautical anchor",
  "ship anchor",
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
    nameEs: "Hierro con anclaje de forja",
    nameEn: "Welded anvil plinth, stirrup or open anchor",
    geometryEs:
      "Pies inferiores de las iniciales soldados tangencialmente sobre zócalo de yunque recto, estribo vaquero estilizado, ancla abierta de dos puntas o prolongación asimétrica de pie en cola de espuela.",
    geometryEn:
      "Lower feet welded seamlessly onto a flat anvil plinth, stylized vaquero stirrup, open two-prong forged anchor, or asymmetric spur-tail leg underneath.",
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
      "Roman flared serif capitals left to right via shared stem or welded belt bar, flared serif feet",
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
      "Roman capitals intertwined via harmonic crossing and continuous lower forged bridge, flared serif feet",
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
    nameEs: "Hierro con anclaje de forja",
    nameEn: "Forged anvil plinth, stirrup or open anchor",
    blueprintEs:
      "Los pies inferiores se sueldan sobre un zócalo de yunque recto, estribo vaquero estilizado, ancla abierta de dos puntas o pie prolongado en espuela.",
    blueprintEn:
      "Lower feet welded seamlessly onto a flat anvil plinth, stylized vaquero stirrup, open two-prong anchor, or asymmetric spur-tail leg.",
    clauseEn:
      "unframed forged capitals welded cleanly at base onto a sturdy flat anvil plinth with tapered shoulders, asymmetric spur-tail leg, solid stroke weight and balanced lateral poise",
    fabricationEn: "seamless basal weld removes disconnected floating elements and strengthens casting bridges",
    signature: /anvil plinth|plinth|stirrup|spur yoke|spur tail|anchor|bracket|semicircle cradle|crescent/i,
    clientReasonEs:
      "Pies soldados directamente sobre zócalo firme de yunque, estribo vaquero o ancla abierta de forja sin piezas sueltas.",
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
  "hairline",
  "thin calligraphy",
  "fashion monogram",
  "wine label",
  "nautical anchor",
  "ship anchor",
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
      clauseEn:
        "sculpted bull-ranch ironwork united firmly along a shared vertical stem with bold uniform bar thickness, hammer-flared anvil feet and generous counter clearance",
      signatures: [WELD_ARCHITECTURES.ARQ_ASTA_COMPARTIDA.signature],
    },
    ARQ_MONOGRAMA_ENLAZADO: {
      clauseEn:
        "authentic Andalusian ranch ironwork woven through a solid lower forged bridge, taut wrought-iron curves and sturdy flared anvil terminals with crisp white space",
      signatures: [WELD_ARCHITECTURES.ARQ_MONOGRAMA_ENLAZADO.signature],
    },
    ARQ_CORONA_GANADERA: {
      clauseEn:
        "unframed tangentially welded ranch capitals crowned above by an open three-prong livestock crown with bold circular forged pearl tips and steady blacksmith poise",
      signatures: [WELD_ARCHITECTURES.ARQ_CORONA_GANADERA.signature],
    },
    ARQ_ARCO_FORJA: {
      clauseEn:
        "compact base-welded capitals framed cleanly inside a symmetrical open omega horseshoe arch of heavy uniform iron with outward flared anvil feet",
      signatures: [WELD_ARCHITECTURES.ARQ_ARCO_FORJA.signature],
    },
    ARQ_SELLO_ANCLA: {
      clauseEn:
        "dehesa ranch seal grounding lower limbs cleanly onto a forged horizontal anvil plinth or stylized vaquero stirrup yoke with solid bar contrast",
      signatures: [WELD_ARCHITECTURES.ARQ_SELLO_ANCLA.signature],
    },
  },
  MONOGRAMA: {
    ARQ_ASTA_COMPARTIDA: {
      clauseEn:
        "stately Andalusian PRE horse iron united seamlessly along a sturdy shared upright shaft with bold uniform bar weight and flared anvil feet",
      signatures: [WELD_ARCHITECTURES.ARQ_ASTA_COMPARTIDA.signature],
    },
    ARQ_MONOGRAMA_ENLAZADO: {
      clauseEn:
        "noble PRE stud ironwork linked via a solid ascending spur-bridge ligature, heavy curved wrought iron and clean open anti-blotch spacing",
      signatures: [WELD_ARCHITECTURES.ARQ_MONOGRAMA_ENLAZADO.signature],
    },
    ARQ_CORONA_GANADERA: {
      clauseEn:
        "unframed sturdy PRE capitals crowned above by an open three-prong livestock crown with bold circular forged pearl tips and classic field balance",
      signatures: [WELD_ARCHITECTURES.ARQ_CORONA_GANADERA.signature],
    },
    ARQ_ARCO_FORJA: {
      clauseEn:
        "sturdy stud capitals framed inside one tall open vertical oval iron loop with hammer-flared base feet and wide breathing room",
      signatures: [/oval|horseshoe|arch/i],
    },
    ARQ_SELLO_ANCLA: {
      clauseEn:
        "equestrian stud iron fusing lower limbs cleanly onto a forged vaquero stirrup yoke with balanced shoulder stance and uniform bar weight",
      signatures: [WELD_ARCHITECTURES.ARQ_SELLO_ANCLA.signature],
    },
  },
  HERALDICO: {
    ARQ_ASTA_COMPARTIDA: {
      clauseEn:
        "unframed solemn lapidary cattle brand united through one sturdy shared central stem with bold flat-bar weight and hammer-flared anvil feet",
      signatures: [WELD_ARCHITECTURES.ARQ_ASTA_COMPARTIDA.signature],
    },
    ARQ_MONOGRAMA_ENLAZADO: {
      clauseEn:
        "solemn manor house ironwork joined via crisp tangential waist contact, bold wrought-iron terminals and clear anti-blotch white counter space",
      signatures: [WELD_ARCHITECTURES.ARQ_MONOGRAMA_ENLAZADO.signature],
    },
    ARQ_CORONA_GANADERA: {
      clauseEn:
        "unframed solemn lapidary capitals crowned above by an open three-prong livestock crown with bold circular forged pearl tips and steady margin",
      signatures: [WELD_ARCHITECTURES.ARQ_CORONA_GANADERA.signature],
    },
    ARQ_ARCO_FORJA: {
      clauseEn:
        "solemn lapidary capitals framed with generous white air inside one crisp open heraldic cartouche iron outline with open flared base",
      signatures: [/horseshoe|arch|cartouche/i],
    },
    ARQ_SELLO_ANCLA: {
      clauseEn:
        "rural manor brand resting lower limbs cleanly welded onto a sturdy flat horizontal forged anvil plinth with outward flared iron feet",
      signatures: [WELD_ARCHITECTURES.ARQ_SELLO_ANCLA.signature],
    },
  },
  GEOMETRICO: {
    ARQ_ASTA_COMPARTIDA: {
      clauseEn:
        "architectural Spanish casta iron sharing a clean central axis with solid flat-bar weight, flared wedge ends and wide counter clarity",
      signatures: [WELD_ARCHITECTURES.ARQ_ASTA_COMPARTIDA.signature],
    },
    ARQ_MONOGRAMA_ENLAZADO: {
      clauseEn:
        "calibrated ranch ligature uniting curved and straight iron bars through a clean tangential arc weld with uniform blacksmith weight",
      signatures: [WELD_ARCHITECTURES.ARQ_MONOGRAMA_ENLAZADO.signature],
    },
    ARQ_CORONA_GANADERA: {
      clauseEn:
        "unframed architectural forged capitals crowned above by an open three-prong livestock crown with circular forged pearl tips",
      signatures: [WELD_ARCHITECTURES.ARQ_CORONA_GANADERA.signature],
    },
    ARQ_ARCO_FORJA: {
      clauseEn:
        "clean semicircular open omega arch with flared anvil feet framing compact welded capitals with generous white air",
      signatures: [/horseshoe|arch|omega/i],
    },
    ARQ_SELLO_ANCLA: {
      clauseEn:
        "clean architectural casta iron grounded solidly onto a flat horizontal anvil plinth with bold forged spur-tail balance",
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

const SINGLE_SCHOOL_FORMS: Record<
  SchoolV3,
  Record<Exclude<ArchetypeV3, "ARQ_CORONA_GANADERA">, string>
> = {
  TRADICIONAL: {
    ARQ_ASTA_COMPARTIDA:
      "unframed solitary Roman Spanish ranch capital forged in bold uniform flat-bar iron with hammer-flared anvil feet and generous open interior clearance",
    ARQ_MONOGRAMA_ENLAZADO:
      "solitary Roman cattle brand capital centered inside one heavy open C-curved wrought-iron seal bar with ample white clearance",
    ARQ_ARCO_FORJA:
      "symmetrical open omega horseshoe arch of bold uniform bar thickness framing the solitary upright Roman capital cleanly with ample white air",
    ARQ_SELLO_ANCLA:
      "unframed solitary Roman capital welded solidly onto a sturdy flat horizontal forged anvil plinth underneath with outward flared iron shoulders",
  },
  MONOGRAMA: {
    ARQ_ASTA_COMPARTIDA:
      "unframed sturdy Spanish PRE equestrian capital forged in bold uniform wrought-iron bar with hammer-flared anvil terminals and wide open clearance",
    ARQ_MONOGRAMA_ENLAZADO:
      "solitary PRE equestrian capital framed cleanly inside one open elliptical wrought-iron seal collar of uniform bar weight and luminous counter air",
    ARQ_ARCO_FORJA:
      "stately solitary PRE capital centered with wide breathing space inside one open omega horseshoe iron arch with flared anvil feet",
    ARQ_SELLO_ANCLA:
      "unframed equestrian capital welded cleanly onto a sturdy forged horizontal vaquero stirrup base underneath preserving the entire letter intact",
  },
  HERALDICO: {
    ARQ_ASTA_COMPARTIDA:
      "unframed solemn lapidary Spanish cattle capital forged upright in bold uniform flat-bar iron with crisp hammer-flared anvil feet",
    ARQ_MONOGRAMA_ENLAZADO:
      "solemn lapidary capital framed inside one crisp open architectural wrought-iron seal contour with steady balance and wide white space",
    ARQ_ARCO_FORJA:
      "lapidary capital centered cleanly with ample white interior clearance inside one symmetrical open omega wrought-iron horseshoe arch with flared feet",
    ARQ_SELLO_ANCLA:
      "unframed lapidary letter resting solidly welded onto a flat horizontal forged anvil plinth underneath with flared wrought-iron brackets",
  },
  GEOMETRICO: {
    ARQ_ASTA_COMPARTIDA:
      "unframed compass-and-ruler capital forged in bold uniform bar thickness with crisp blunt flared wedge ends and solid architectural stance",
    ARQ_MONOGRAMA_ENLAZADO:
      "geometric architectural capital framed cleanly inside one open circular compass-built iron collar of uniform bar weight and clean air",
    ARQ_ARCO_FORJA:
      "geometric compass-built letter centered cleanly inside a semicircular open omega horseshoe arch with square anvil feet and ample air",
    ARQ_SELLO_ANCLA:
      "unframed architectural geometric letter welded cleanly onto a flat horizontal anvil plinth or stylized vaquero stirrup yoke underneath",
  },
};

const SINGLE_SCHOOL_FINIAL_FORMS: Record<SchoolV3, Record<FinialChoiceV3, string>> = {
  TRADICIONAL: {
    CRUZ: "unframed monumental Roman Spanish ranch letter crowned above by a robust forged ranch cross matching full iron bar thickness",
    CORONA:
      "unframed monumental Roman Spanish ranch letter crowned above by an open three-prong livestock crown with bold circular forged pearl tips",
    AUTO:
      "unframed monumental Roman Spanish ranch letter crowned above by an open three-prong livestock crown with bold circular forged pearl tips",
    ESPUELA:
      "unframed Roman letter welded cleanly onto a symmetrical open spur yoke base with ample crisp breathing room",
    ANCLA:
      "unframed Roman letter welded cleanly onto a heavy flat-bar forged anvil prong plinth with balanced flared feet",
    NONE: "unframed monumental upright forged Roman Spanish ranch letter with flared anvil feet and generous counter air",
  },
  MONOGRAMA: {
    CRUZ: "unframed sturdy Spanish PRE letter crowned above by a robust forged cross matching main flat-bar stroke weight and flared terminals",
    CORONA:
      "unframed sturdy Spanish PRE letter crowned above by an open three-prong livestock crown with bold circular forged pearl tips",
    AUTO:
      "unframed sturdy Spanish PRE letter crowned above by an open three-prong livestock crown with bold circular forged pearl tips",
    ESPUELA:
      "unframed sturdy PRE letter whose base welds cleanly onto a bold symmetrical open spur yoke base with open counters",
    ANCLA:
      "unframed sturdy PRE letter resting welded onto a balanced flat-bar forged anchor prong plinth underneath",
    NONE: "unframed sturdy Spanish PRE vertical letter with hammer-flared anvil terminals, clean waist stance and wide negative space",
  },
  HERALDICO: {
    CRUZ: "unframed solemn lapidary letter crowned centrally above by a robust forged cross-potent matching full stem bar thickness",
    CORONA:
      "unframed solemn lapidary letter crowned centrally above by an open three-prong livestock crown with bold circular forged pearl tips",
    AUTO:
      "unframed solemn lapidary letter crowned centrally above by an open three-prong livestock crown with bold circular forged pearl tips",
    ESPUELA:
      "unframed solemn lapidary letter welded cleanly onto a lower open forged spur bracket with outward flared iron tips",
    ANCLA:
      "unframed solemn lapidary letter resting onto a heavy horizontal flat-bar forged anchor prong plinth with flared feet",
    NONE: "unframed solemn lapidary upright letter with flared wrought-iron serif terminals and ample white interior clearance",
  },
  GEOMETRICO: {
    CRUZ: "unframed compass-and-ruler letter crowned cleanly above with a robust orthogonal forged cross matching full stem thickness",
    CORONA:
      "unframed compass-and-ruler letter crowned cleanly above by a geometric three-prong triple-disc livestock crown with circular forged pearl tips",
    AUTO:
      "unframed compass-and-ruler letter crowned cleanly above by a geometric three-prong triple-disc livestock crown with circular forged pearl tips",
    ESPUELA:
      "unframed compass-and-ruler letter welded cleanly onto a calibrated angular open spur wedge base below",
    ANCLA:
      "unframed compass-and-ruler letter resting onto a flat geometric forged anchor prong plinth with blunt flared wedge tips",
    NONE: "unframed pure compass-and-ruler upright letter with blunt flared wedge ends and balanced geometric stance",
  },
};

export function singleLetterClause(
  archetype: ArchetypeV3,
  _initials: string,
  finial: FinialChoiceV3,
  school: SchoolV3 = "TRADICIONAL",
): string {
  const lead = "solitary sculpted glyph of crisp orthographic contrast";
  if (archetype === "ARQ_CORONA_GANADERA") {
    return `${lead}, ${SINGLE_SCHOOL_FINIAL_FORMS[school][resolveFinial(archetype, finial)]}`;
  }
  return `${lead}, ${SINGLE_SCHOOL_FORMS[school][archetype]}`;
}

const SINGLE_SCHOOL_BLUEPRINT_LEADS: Record<SchoolV3, string> = {
  TRADICIONAL: "Inicial única romana ganadera clásica de Jerez y Sevilla, trazo noble y limpio.",
  MONOGRAMA: "Inicial única de alta joyería ecuestre, curvas fluidas y aire generoso.",
  HERALDICO: "Inicial única lapidaria solemne de casa noble española.",
  GEOMETRICO: "Inicial única en monolínea arquitectónica de ángulos limpios y ritmo contemporáneo.",
};

const SINGLE_ARCHETYPE_BLUEPRINTS: Record<Exclude<ArchetypeV3, "ARQ_CORONA_GANADERA">, string> = {
  ARQ_ASTA_COMPARTIDA:
    "Inicial exenta monumental de pletina forjada con remates acampanados limpios, sin marcos ni barras atravesando el asta.",
  ARQ_MONOGRAMA_ENLAZADO:
    "Inicial única enmarcada por un sello abierto minimalista adaptado a la escuela, con aire generoso.",
  ARQ_ARCO_FORJA:
    "La inicial única intacta se centra con respiro dentro de una herradura omega abierta de grosor uniforme.",
  ARQ_SELLO_ANCLA:
    "La inicial única intacta se asienta limpia sobre una base horizontal de yunque o estribo estilizado, sin duplicarse.",
};

export function singleLetterBlueprint(
  archetype: ArchetypeV3,
  finial: FinialChoiceV3,
  school: SchoolV3 = "TRADICIONAL",
): string {
  const lead = SINGLE_SCHOOL_BLUEPRINT_LEADS[school];
  if (archetype === "ARQ_CORONA_GANADERA") {
    const resolved = resolveFinial(archetype, finial);
    if (resolved === "NONE") {
      return `${lead} Inicial exenta monumental con anatomía intacta, base limpia y sin remate superior.`;
    }
    if (resolved === "CRUZ") {
      return `${lead} Inicial coronada arriba por cruz de forja robusta del mismo grosor que el trazo principal.`;
    }
    return `${lead} Inicial coronada centrada con corona abierta de tres puntas perladas y base limpia.`;
  }
  return `${lead} ${SINGLE_ARCHETYPE_BLUEPRINTS[archetype]}`;
}

const SINGLE_SCHOOL_REASONS: Record<SchoolV3, string> = {
  TRADICIONAL: "Inicial única romana de estética ganadera clásica: trazo firme y elegante de Jerez.",
  MONOGRAMA: "Inicial única ecuestre de alta joyería: fluidez armónica y porte aristocrático.",
  HERALDICO: "Inicial única lapidaria de casa noble: solemnidad clásica y trazo limpio.",
  GEOMETRICO: "Inicial única en monolínea arquitectónica: pureza geométrica sin artificios.",
};

const SINGLE_FINIAL_REASONS: Record<FinialChoiceV3, string> = {
  CRUZ: "Con la cruz robusta de forja arriba del mismo grosor que el asta.",
  CORONA: "Con la corona ganadera abierta de tres puntas arriba.",
  AUTO: "Con la corona ganadera abierta de tres puntas arriba.",
  ESPUELA: "Asentada sobre base de espuela abierta simétrica, lectura natural de campo.",
  ANCLA: "Asentada sobre base sólida de yunque anclado, aplomo clásico de taller.",
  NONE: "Sin remate superior, pureza escultórica intacta.",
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
  if (archetype === "ARQ_ASTA_COMPARTIDA") {
    return `${SINGLE_SCHOOL_REASONS[school]} Silueta exenta pura sin marcos ni cortes.`;
  }
  if (archetype === "ARQ_ARCO_FORJA") {
    return `${SINGLE_SCHOOL_REASONS[school]} Centrada con respiro dentro de una herradura clásica abierta.`;
  }
  if (archetype === "ARQ_SELLO_ANCLA") {
    return `${SINGLE_SCHOOL_REASONS[school]} Asentada limpia sobre anclaje horizontal de yunque o estribo.`;
  }
  if (archetype === "ARQ_MONOGRAMA_ENLAZADO") {
    return `${SINGLE_SCHOOL_REASONS[school]} Enmarcada en sello abierto contemporáneo con amplia luz interior.`;
  }
  return SINGLE_SCHOOL_REASONS[school];
}

const SINGLE_SCHOOL_FABRICATION: Record<SchoolV3, string> = {
  TRADICIONAL: "one sturdy flat-bar Roman ranch capital in uniform forged weight, intact anatomy, anti-blotch air",
  MONOGRAMA: "one bold uniform-bar PRE equestrian capital with clean open counters and flared anvil feet",
  HERALDICO: "one solemn flat-bar lapidary capital in bold wrought iron with wide white interior air",
  GEOMETRICO: "one bold flat-bar geometric capital with crisp precise forge joints",
};

const SINGLE_SCHOOL_CROWNED_FABRICATION: Record<SchoolV3, string> = {
  TRADICIONAL: "intact bold ranch letter beneath a full-weight forged livestock finial with wide spacing",
  MONOGRAMA: "intact bold PRE letter beneath a proportional wrought-iron finial with generous air",
  HERALDICO: "intact lapidary letter beneath a robust uniform-bar finial with balanced spacing",
  GEOMETRICO: "intact flat-bar geometric letter beneath an orthogonal finial with clean clearance",
};

export function singleLetterFabrication(
  archetype: ArchetypeV3,
  school: SchoolV3 = "TRADICIONAL",
): string {
  if (archetype === "ARQ_CORONA_GANADERA") return SINGLE_SCHOOL_CROWNED_FABRICATION[school];
  return SINGLE_SCHOOL_FABRICATION[school];
}

const SINGLE_SCHOOL_ANCHORS: Record<SchoolV3, string> = {
  TRADICIONAL: "Bold heavy flat-bar Spanish fighting-bull cattle branding iron in solid #000000 ink centered on pure #FFFFFF white background",
  MONOGRAMA: "Sturdy Andalusian PRE horse stud cattle-iron mark forged in bold uniform wrought-iron bar in solid #000000 ink centered on pure #FFFFFF white background",
  HERALDICO: "Authoritative Spanish rural manor cattle-iron mark forged in solid uniform lapidary wrought-iron bar in solid #000000 ink centered on pure #FFFFFF white background",
  GEOMETRICO: "Bold architectural Spanish casta cattle-iron mark forged in crisp uniform flat-bar iron in solid #000000 ink centered on pure #FFFFFF white background",
};

const PAIR_SCHOOL_ANCHORS: Record<SchoolV3, string> = {
  TRADICIONAL: "Bold heavy flat-bar Spanish fighting-bull cattle brand monogram in solid #000000 ink centered on pure #FFFFFF white background",
  MONOGRAMA: "Sturdy Andalusian PRE horse stud cattle-iron monogram forged in bold uniform wrought-iron bar in solid #000000 ink centered on pure #FFFFFF white background",
  HERALDICO: "Authoritative Spanish rural manor cattle-iron monogram forged in solid uniform lapidary wrought-iron bar in solid #000000 ink centered on pure #FFFFFF white background",
  GEOMETRICO: "Bold architectural Spanish casta cattle-iron monogram forged in crisp uniform flat-bar iron in solid #000000 ink centered on pure #FFFFFF white background",
};

export function quotedInitialsPhrase(initials: string): string {
  const letters = [...initials];
  if (letters.length === 1) {
    return `single upright uppercase letter "${letters[0]}"`;
  }
  if (letters.length === 2) {
    return `uppercase letters "${letters[0]}" and "${letters[1]}" reading strictly left to right`;
  }
  return `uppercase letters "${letters[0]}", "${letters[1]}" and "${letters[2]}" reading strictly left to right`;
}

export function styleAnchor(initials: string, school: SchoolV3 = "TRADICIONAL"): string {
  const anchors = isSingleLetter(initials) ? SINGLE_SCHOOL_ANCHORS : PAIR_SCHOOL_ANCHORS;
  return `${anchors[school]} featuring ${quotedInitialsPhrase(initials)}`;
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
    "horizontally left to right",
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
      `Repeated initials in "${initials}": keep characters aligned horizontally left to right connected via flared lower base bridge, mid-height belt bar or welded crescent cradle so overlapping never invents an unwanted M/W/8 ghost letter.`,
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

export function archetypeLabelFor(archetype: ArchetypeV3, finial: FinialChoiceV3, initials = ""): string {
  if (isSingleLetter(initials)) {
    if (archetype === "ARQ_ASTA_COMPARTIDA") return "Inicial exenta de forja";
    if (archetype === "ARQ_ARCO_FORJA") return "Inicial en herradura abierta";
    if (archetype === "ARQ_SELLO_ANCLA") return "Inicial sobre anclaje de yunque";
    if (archetype === "ARQ_MONOGRAMA_ENLAZADO") return "Inicial en sello abierto";
    const resolved = resolveFinial(archetype, finial);
    if (resolved === "CRUZ") return "Inicial con cruz de forja";
    if (resolved === "NONE") return "Inicial exenta monumental";
    return "Inicial coronada";
  }
  if (archetype === "ARQ_CORONA_GANADERA") {
    const resolved = resolveFinial(archetype, finial);
    if (resolved === "CRUZ") return "Hierro con cruz tradicional";
    if (resolved === "NONE") return "Hierro de trazo puro";
  }
  if (archetype === "ARQ_ARCO_FORJA") return "Hierro en herradura clásica";
  if (archetype === "ARQ_SELLO_ANCLA") return "Hierro con anclaje de forja";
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
