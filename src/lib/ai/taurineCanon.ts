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
    en: "Classic Spanish equestrian and ranching branding iron elegance: sober Jerez and Seville heritage craft, noble proportions and refined clean strokes.",
  },
  {
    es: "Tinta plana negra #000000 sobre fondo blanco #FFFFFF, sin grises, degradados ni sombras.",
    en: "Flat solid black #000000 ink on pure white #FFFFFF background, no greys, gradients or shadows.",
  },
  {
    es: "Grosor de trazo uniforme y margen blanco generoso en todo el perímetro.",
    en: "Uniform clean bar thickness, generous white margin on every side.",
  },
  {
    es: "Lectura estricta de izquierda a derecha, anatomía intacta de las letras y jamás espejadas.",
    en: "Strict left-to-right reading of intact classic letterforms, never mirrored, bent or amputated.",
  },
  {
    es: "Un único gesto arquitectónico elegante por marca, sin puntas bifurcadas ni estética rúnica o tribal.",
    en: "One single clean architectural gesture per mark, classic flared or clean terminals, no forked tips, no split Y-shaped serifs, no runic or tribal spikes.",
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
    nameEs: "Monograma de eje clásico",
    nameEn: "Classic shared-axis monogram",
    geometryEs: "Iniciales estilizadas de proporciones nobles unidas con sutileza por una serifa o eje natural, sin deformar ninguna letra.",
    geometryEn: "Stylized capitals of noble proportion subtly joined along a natural shared axis with intact silhouettes.",
  },
  MONOGRAMA_ENLAZADO: {
    code: "MONOGRAMA_ENLAZADO",
    nameEs: "Monograma enlazado clásico",
    nameEn: "Classic linked monogram",
    geometryEs: "Ligadura limpia y proporcionada tipo sello ecuestre de lujo, con un único cruce armónico y sin marco.",
    geometryEn: "Clean luxury equestrian-seal ligature with at most one harmonic intersection, generous air and no frame.",
  },
  CORONA_GANADERA: {
    code: "CORONA_GANADERA",
    nameEs: "Hierro coronado tradicional",
    nameEn: "Traditionally crowned iron",
    geometryEs: "Iniciales monumentales intactas con remate fino al 20 % flotando con respiro limpio arriba.",
    geometryEn: "Monumental intact capitals beneath a fine small three-prong ranch coronet floating cleanly above.",
  },
  ARCO_FORJA: {
    code: "ARCO_FORJA",
    nameEs: "Hierro en herradura clásica",
    nameEn: "Classic horseshoe cradle iron",
    geometryEs: "Iniciales limpias e intactas centradas con respiro dentro de una herradura abierta clásica y simétrica, sin retorcer las letras.",
    geometryEn: "Intact clean capitals centered with breathing space inside one fine symmetrical open horseshoe arch.",
  },
  SELLO_ANCLA: {
    code: "SELLO_ANCLA",
    nameEs: "Hierro con media luna clásica",
    nameEn: "Classic crescent-cradle iron",
    geometryEs: "Monograma limpio en lectura horizontal natural asentado con aire sobre una fina media luna ascendente y simétrica debajo.",
    geometryEn: "Horizontal left-to-right clean monogram resting with air above one thin elegant upward crescent cradle underneath.",
  },
};

export const WELD_ARCHITECTURE_CODES = [
  "EJE_COMPARTIDO",
  "COLUMNA_APILADA",
  "ENTRELAZADO",
  "CUSPIDE_CORONADA",
  "ARCO_INTEGRADO",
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
    nameEs: "Monograma de eje clásico",
    nameEn: "Classic noble shared-axis monogram",
    blueprintEs:
      "Iniciales estilizadas de proporciones nobles unidas sutilmente por una serifa o eje natural en lectura horizontal izquierda a derecha, manteniendo intacta cada letra.",
    blueprintEn:
      "Stylized capitals of noble equestrian proportion subtly joined through a shared natural serif axis, reading left-to-right with intact letterforms.",
    clauseEn:
      "tightly welded Roman capitals fused on one natural serif axis, flared feet, left-to-right, never mirrored, no frame",
    fabricationEn: "subtle serif alignment keeps the noble capitals connected cleanly in one balanced piece",
    signature: /natural (?:serif )?axis|shared (?:clean |natural )?axis|shared stem|stepped interlock|subtle(?:ly)? (?:linked|joined)|noble frame|circular ring/i,
    clientReasonEs: "Iniciales de proporciones nobles unidas sutilmente por un eje natural, sin forzar ni deformar la letra.",
  },
  ARQ_MONOGRAMA_ENLAZADO: {
    code: "ENTRELAZADO",
    nameEs: "Monograma enlazado clásico",
    nameEn: "Classic luxury equestrian seal",
    blueprintEs:
      "Ligadura limpia y proporcionada tipo sello ecuestre de lujo con un único cruce armónico y contraformas abiertas y generosas, sin marco.",
    blueprintEn:
      "Clean proportioned luxury equestrian-seal ligature with one harmonic crossing, generous open counters, intact letters and no frame.",
    clauseEn:
      "clean luxury equestrian-seal monogram, capitals intertwined through one harmonic crossing, open counters, intact letters, no frame",
    fabricationEn: "one clean harmonic intersection preserves open counters and balanced fabrication weight",
    signature: /intertwined|interlock|harmonic crossing|scrolls|lozenge|diamond|45-degree bevel|graceful/i,
    clientReasonEs: "Ligadura limpia y proporcionada tipo sello ecuestre de lujo, con un único cruce armónico.",
  },
  ARQ_CORONA_GANADERA: {
    code: "CUSPIDE_CORONADA",
    nameEs: "Monograma de remate noble",
    nameEn: "Monumental capitals with floating finial",
    blueprintEs:
      "Iniciales monumentales intactas con el remate elegido al veinte por ciento de la altura flotando con respiro limpio arriba, y base limpia.",
    blueprintEn:
      "Monumental intact capitals beneath a fine small top finial at twenty percent height floating with clean breathing room above and a clean base.",
    clauseEn:
      "monumental intact capitals, small fine three-prong coronet with tiny dots at twenty percent of the monogram height, never oversized, clean base",
    fabricationEn: "clean breathing space separates the intact monumental letters from the centered fine top finial",
    signature: /crown|finial|three-prong|two-bar cross|iron cross|coronet|pure silhouette|clean base|upper apex/i,
    clientReasonEs: "Iniciales monumentales intactas con remate fino flotando arriba con aire limpio y equilibrado.",
  },
  ARQ_ARCO_FORJA: {
    code: "ARCO_INTEGRADO",
    nameEs: "Hierro en herradura clásica",
    nameEn: "Classic horseshoe cradle",
    blueprintEs:
      "Las iniciales limpias e intactas se centran con respiro generoso dentro de una herradura clásica abierta y perfectamente simétrica, sin retorcer ni fusionar las letras.",
    blueprintEn:
      "Intact clean capitals centered with generous breathing room inside a classic open symmetrical horseshoe arch, letters never bent or distorted.",
    clauseEn:
      "tightly welded capitals joined at base inside one symmetrical open horseshoe arch, outward-flared feet, never bent, fused or twisted",
    fabricationEn: "open breathing space around the joined capitals keeps the symmetrical omega horseshoe arch crisp at every scale",
    signature: /horseshoe|semicircular|arch|oval curve|circular ring|cartouche/i,
    clientReasonEs: "Iniciales intactas centradas con respiro dentro de una herradura clásica abierta y simétrica.",
  },
  ARQ_SELLO_ANCLA: {
    code: "COLUMNA_APILADA",
    nameEs: "Hierro con media luna clásica",
    nameEn: "Classic upward crescent cradle",
    blueprintEs:
      "El monograma limpio en lectura horizontal natural se asienta con aire sobre una fina media luna ascendente elegante y simétrica debajo, al estilo de la ganadería andaluza.",
    blueprintEn:
      "Clean horizontal monogram reading left-to-right poised with breathing air above one thin symmetrical upward crescent cradle underneath, never stacked.",
    clauseEn:
      "tightly welded capitals in natural horizontal reading, flared feet, poised over one wide upward crescent cradle, never stacked",
    fabricationEn: "the thin upward crescent cradle balances smoothly beneath the horizontal monogram with crisp open clearance",
    signature: /crescent|cradle|hexagonal/i,
    clientReasonEs: "Monograma horizontal limpio asentado con aire sobre una fina media luna ascendente de ganadería andaluza.",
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
        "fluid haute-joaillerie capitals subtly linked on one natural axis, graceful curves, intact anatomy, generous air, no frame",
      signatures: [WELD_ARCHITECTURES.ARQ_ASTA_COMPARTIDA.signature],
    },
    ARQ_MONOGRAMA_ENLAZADO: {
      clauseEn:
        "editorial jewelry monogram, fluid capitals intertwined at one harmonic crossing, generous open counters, intact forms, no frame",
      signatures: [WELD_ARCHITECTURES.ARQ_MONOGRAMA_ENLAZADO.signature],
    },
    ARQ_CORONA_GANADERA: {
      clauseEn: WELD_ARCHITECTURES.ARQ_CORONA_GANADERA.clauseEn,
      signatures: [WELD_ARCHITECTURES.ARQ_CORONA_GANADERA.signature],
    },
    ARQ_ARCO_FORJA: {
      clauseEn:
        "clean editorial capitals centered with breathing space inside a thin open oval curve, intact forms, never touching",
      signatures: [/oval curve|horseshoe|arch/i],
    },
    ARQ_SELLO_ANCLA: {
      clauseEn:
        "editorial monogram in natural horizontal reading poised with clear gap above one wide thin single-stroke upward crescent cradle spanning beneath all letters, no frame",
      signatures: [WELD_ARCHITECTURES.ARQ_SELLO_ANCLA.signature],
    },
  },
  HERALDICO: {
    ARQ_ASTA_COMPARTIDA: {
      clauseEn:
        "solemn lapidary capitals subtly joined on one natural axis, centered inside a thin open wire escutcheon contour",
      signatures: [WELD_ARCHITECTURES.ARQ_ASTA_COMPARTIDA.signature, /escutcheon/i],
    },
    ARQ_MONOGRAMA_ENLAZADO: {
      clauseEn:
        "noble lapidary capitals intertwined at one harmonic crossing, flanked by two thin symmetrical classic scrolls, open margins",
      signatures: [WELD_ARCHITECTURES.ARQ_MONOGRAMA_ENLAZADO.signature, /scroll/i],
    },
    ARQ_CORONA_GANADERA: {
      clauseEn: WELD_ARCHITECTURES.ARQ_CORONA_GANADERA.clauseEn,
      signatures: [WELD_ARCHITECTURES.ARQ_CORONA_GANADERA.signature],
    },
    ARQ_ARCO_FORJA: {
      clauseEn:
        "noble lapidary capitals centered with air inside a symmetrical open horseshoe arch with thin heraldic cartouche outline",
      signatures: [/horseshoe|arch/i, /cartouche/i],
    },
    ARQ_SELLO_ANCLA: {
      clauseEn:
        "lapidary capitals in natural horizontal reading balanced with clear gap above one wide single-stroke symmetrical upward crescent cradle spanning underneath, never hollow boat",
      signatures: [WELD_ARCHITECTURES.ARQ_SELLO_ANCLA.signature],
    },
  },
  GEOMETRICO: {
    ARQ_ASTA_COMPARTIDA: {
      clauseEn:
        "architectural monoline capitals aligned along one shared axis, crisp angles, centered inside a thin open circular ring",
      signatures: [WELD_ARCHITECTURES.ARQ_ASTA_COMPARTIDA.signature, /circular ring/i],
    },
    ARQ_MONOGRAMA_ENLAZADO: {
      clauseEn:
        "monoline capitals interlocked at one crisp geometric crossing inside a thin open diamond contour, generous white space",
      signatures: [WELD_ARCHITECTURES.ARQ_MONOGRAMA_ENLAZADO.signature, /diamond/i],
    },
    ARQ_CORONA_GANADERA: {
      clauseEn: WELD_ARCHITECTURES.ARQ_CORONA_GANADERA.clauseEn,
      signatures: [WELD_ARCHITECTURES.ARQ_CORONA_GANADERA.signature],
    },
    ARQ_ARCO_FORJA: {
      clauseEn:
        "pure monoline capitals centered cleanly inside one uniform symmetrical semicircular horseshoe arch, generous clearance, never touching",
      signatures: [/horseshoe|arch/i, /symmetrical/i],
    },
    ARQ_SELLO_ANCLA: {
      clauseEn:
        "monoline capitals in horizontal left-to-right alignment resting with clear gap above one wide uniform single-stroke upward crescent cradle spanning evenly under all letters",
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
  return `exactly one single solitary capital letter "${initials}", never duplicated, never repeated twice, never doubled as "${initials}${initials}"`;
}

const SINGLE_SCHOOL_ANCHOR_LEADS: Record<SchoolV3, string> = {
  TRADICIONAL: "Spanish Jerez ranch branding iron, noble Roman flared-serif",
  MONOGRAMA: "Spanish editorial luxury monogram seal, fluid haute-joaillerie",
  HERALDICO: "Spanish noble lapidary branding iron, solemn Roman",
  GEOMETRICO: "Spanish architectural ranch iron, pure monoline",
};

const SINGLE_SCHOOL_FORMS: Record<
  SchoolV3,
  Record<Exclude<ArchetypeV3, "ARQ_CORONA_GANADERA">, string>
> = {
  TRADICIONAL: {
    ARQ_ASTA_COMPARTIDA: "forged vertical anchor shaft, flared open feet, curved hook terminals",
    ARQ_MONOGRAMA_ENLAZADO: "sweeping forged spur-tail flourish, flared open Roman feet, crisp bar",
    ARQ_ARCO_FORJA: "centered inside an open omega wrought-iron arch with flared feet",
    ARQ_SELLO_ANCLA: "poised cleanly above one wide single-stroke upward crescent cradle underneath",
  },
  MONOGRAMA: {
    ARQ_ASTA_COMPARTIDA: "monumental editorial letter anchored to one flared vertical forged shaft",
    ARQ_MONOGRAMA_ENLAZADO: "sweeping forged ribbon loop and curved hook flourish, open counters",
    ARQ_ARCO_FORJA: "centered with breathing space inside one open oval wrought-iron ring",
    ARQ_SELLO_ANCLA: "poised with air above one wide hairline upward crescent cradle",
  },
  HERALDICO: {
    ARQ_ASTA_COMPARTIDA: "solemn lapidary letter inside one open wire escutcheon, hook feet",
    ARQ_MONOGRAMA_ENLAZADO: "lapidary letter flanked by symmetrical forged scrolls, open heraldic lozenge",
    ARQ_ARCO_FORJA: "centered inside an open omega arch with heraldic cartouche outline",
    ARQ_SELLO_ANCLA: "lapidary letter balanced above one symmetrical heraldic anchor scroll cradle",
  },
  GEOMETRICO: {
    ARQ_ASTA_COMPARTIDA: "architectural monoline letter crossed cleanly by one beveled datum bar",
    ARQ_MONOGRAMA_ENLAZADO: "monoline geometric letter with chamfered yoke and forged spur-tail terminal",
    ARQ_ARCO_FORJA: "centered with clearance inside one open omega ring, flared tips",
    ARQ_SELLO_ANCLA: "monoline letter inscribed cleanly inside one thin uniform hexagonal collar",
  },
};

const SINGLE_SCHOOL_FINIAL_FORMS: Record<SchoolV3, Record<FinialChoiceV3, string>> = {
  TRADICIONAL: {
    CRUZ: "small clean traditional iron cross floating cleanly above",
    CORONA: "fine three-prong coronet at twenty percent height above, no cross",
    AUTO: "fine three-prong coronet at twenty percent height above, no cross",
    ESPUELA: "open symmetrical curved spur resting cleanly at the foot",
    ANCLA: "refined symmetrical anchor base balanced cleanly under the letter",
    NONE: "pure monumental Roman letter, generous white margin, no finial",
  },
  MONOGRAMA: {
    CRUZ: "one hairline cross floating cleanly centered above the letter",
    CORONA: "hairline three-prong coronet at twenty percent height above, no cross",
    AUTO: "hairline three-prong coronet at twenty percent height above, no cross",
    ESPUELA: "delicate curved spur resting cleanly beneath the hairline foot",
    ANCLA: "thin symmetrical anchor base balanced beneath the letter",
    NONE: "pure editorial hairline letter, generous air, no crown or cross",
  },
  HERALDICO: {
    CRUZ: "thin noble heraldic cross floating cleanly above a ceremonial letter",
    CORONA: "lapidary coronet at twenty percent height floating above, no cross",
    AUTO: "lapidary coronet at twenty percent height floating above, no cross",
    ESPUELA: "noble symmetrical spur balanced beneath the lapidary foot",
    ANCLA: "heraldic symmetrical anchor base balanced cleanly under the letter",
    NONE: "solemn lapidary letter on a clean ceremonial baseline, no finial",
  },
  GEOMETRICO: {
    CRUZ: "crisp geometric cross floating cleanly above the monoline letter",
    CORONA: "angular three-prong coronet at twenty percent height above, no cross",
    AUTO: "angular three-prong coronet at twenty percent height above, no cross",
    ESPUELA: "clean angular spur beneath the monoline base",
    ANCLA: "clean angular anchor base under the monoline letter",
    NONE: "pure monoline architectural letter, clean base, no finial",
  },
};

export function singleLetterClause(
  archetype: ArchetypeV3,
  initials: string,
  finial: FinialChoiceV3,
  school: SchoolV3 = "TRADICIONAL",
): string {
  const ban = singleLetterBan(initials);
  if (archetype === "ARQ_CORONA_GANADERA") {
    return `${ban}, ${SINGLE_SCHOOL_FINIAL_FORMS[school][resolveFinial(archetype, finial)]}`;
  }
  return `${ban}, ${SINGLE_SCHOOL_FORMS[school][archetype]}`;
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
  TRADICIONAL: "Spanish equestrian ranch branding iron, noble Roman flared-serif capitals",
  MONOGRAMA: "Spanish luxury editorial monogram seal, fluid haute-joaillerie capitals",
  HERALDICO: "Spanish noble lapidary branding iron, solemn Roman capitals",
  GEOMETRICO: "Spanish architectural ranch iron, pure monoline capitals",
};

export function styleAnchor(initials: string, school: SchoolV3 = "TRADICIONAL"): string {
  if (!isSingleLetter(initials)) {
    return `${PAIR_SCHOOL_ANCHORS[school]} "${initials}", solid flat black #000000 on pure white #FFFFFF, uniform clean stroke`;
  }
  const lead = SINGLE_SCHOOL_ANCHOR_LEADS[school];
  return `${lead} capital "${initials}", solid flat black #000000 on pure white #FFFFFF, uniform clean stroke`;
}

export const USE_CASE_FABRICATION: Record<UseCaseV3, string> = {
  FORJA_FISICA: "clean balanced geometry with open counters wide enough to forge without filling",
  JOYERIA_SELLO: "legible at fourteen millimetres with smooth balanced joints and crisp clean contours",
  MARROQUINERIA: "firm clean strokes with clear separation, no closed loops that blur when stamped into leather",
  BORDADO_CAPOTE: "no slivers below embroidery resolution, generous stitch clearance between intact shapes",
  DIGITAL: "crisp open shapes that stay legible at small avatar size",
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
    "upward-curving crescent moon cradle base with flared horn tips",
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
  } else if (straightOrDiag.length >= 2 && diag.includes("M") && diag.includes("V")) {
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
  minStrokeRatio: 0.045,
  maxStrokeRatio: 0.095,
  minClearanceMultiplier: 1.35,
  clearanceMultiplier: {
    FORJA_FISICA: 1.5,
    MARROQUINERIA: 1.4,
    BORDADO_CAPOTE: 1.35,
    JOYERIA_SELLO: 1.25,
    DIGITAL: 1.2,
  } satisfies Record<UseCaseV3, number>,
  maxStrokeVariance: 1.6,
  minInkCoverage: 0.06,
  maxInkCoverage: 0.38,
  maxConnectedComponents: 14,
  minCanvasMarginRatio: 0.12,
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
  "small clean traditional iron cross floating cleanly above the monogram";

export const CROSS_FINIAL_SHORT_CLAUSE_EN = "small clean cross floating above";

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
  return FORGEABILITY_THRESHOLDS.clearanceMultiplier[useCase] ?? V3_USE_CASE_META[useCase].clearanceMultiplier;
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
