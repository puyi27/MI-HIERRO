import { GoogleGenAI } from "@google/genai";
import {
  CANON_BLACKLIST,
  CANON_DIRECTIVES,
  CANON_PROMPT_BANS,
  CROSS_FINIAL_CLAUSE_EN,
  CROSS_FINIAL_SHORT_CLAUSE_EN,
  SCHOOL_GEOMETRIES,
  SIDE_BY_SIDE_PATTERN,
  SINGLE_LETTER_FORBIDDEN_PATTERN,
  SOLID_COMPOSITION_BANS,
  USE_CASE_FABRICATION,
  WELD_ARCHITECTURES,
  canonBrief,
  clientReasonFor,
  describeInitialsAnatomy,
  isSingleLetter,
  singleLetterFabrication,
  letterDuplicationPattern,
  proposalReasonFor,
  resolveFinial,
  singleLetterBlueprint,
  singleLetterClause,
  styleAnchor,
} from "@/lib/ai/taurineCanon";
import type { SanitizedBlacksmithNote } from "@/lib/ai/sanitizeBlacksmithNote";
import {
  V3_ARCHETYPES,
  type ArchetypeV3,
  type ArchitectureV3,
  type FinialChoiceV3,
  type ForgeSessionRequest,
  type SchoolV3,
} from "@/types/forgeV3";

export interface StructuralPrompt {
  archetype: ArchetypeV3;
  prompt: string;
  weldBlueprint: string;
  fabricationCheck: string;
  clientReasonEs: string;
}

export interface DirectorReferenceImage {
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  dataBase64: string;
}

export interface DirectorInput {
  request: ForgeSessionRequest;
  sanitizedNote: SanitizedBlacksmithNote;
  referenceImage?: DirectorReferenceImage | null;
}

export interface DirectorResult {
  prompts: StructuralPrompt[];
  source: "gemini" | "fallback";
  adaptedNote: boolean;
  model: string;
  anatomyBrief: string;
  geminiProposals: number;
  fallbackProposals: number;
}

export const MIN_PROMPT_WORDS = 28;
export const MAX_PROMPT_WORDS = 48;
export const MIN_ACCEPTED_PROMPT_WORDS = 22;
export const MAX_ACCEPTED_PROMPT_WORDS = 55;
export const MAX_TOLERATED_PROMPT_WORDS = 70;
export const DEFAULT_DIRECTOR_MODEL = "gemini-3.8-flash";
export const DIRECTOR_FALLBACK_CHAIN = [
  "gemini-flash-lite-latest",
  "gemini-3.7-flash",
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
] as const;
export const DIRECTOR_FALLBACK_MODEL = "gemini-3.5-flash-lite";
export const DIRECTOR_RETRY_BACKOFF_MS = 600;
export const DIRECTOR_RETRYABLE_STATUSES: readonly number[] = [429, 503];
export const DIRECTOR_TEMPERATURE = 0.68;
export const DIRECTOR_MAX_OUTPUT_TOKENS = 4096;
export const DIRECTOR_TIMEOUT_MS = 18000;
export const DIRECTOR_THINKING_BUDGET = 512;
export const DIRECTOR_LITE_THINKING_BUDGET = 0;
export const DIRECTOR_REASON_MAX_LENGTH = 160;

const CROWN_CLAUSE = "minimal traditional three-prong Spanish ranch crown with small round ball finials";

const CROWN_SCALE_GEOMETRY =
  "full-size, small fine three-prong coronet with tiny dots at twenty percent of the monogram height, never oversized, no cross";

const REFERENCE_CLAUSE =
  "The client attached one reference photo or sketch. Read only its formal and structural DNA: stroke weight, proportions, the energy of a hand sketch, serif type, vertical and horizontal balance, and the style of any arch or base. Ignore every foreign initial in that image and design strictly the requested initials. Respect the chosen finial and the taurine canon. Never trace, copy or imitate a registered brand or its letters, and never import textures, photographs, 3D shading or backgrounds from the image.";

const FINIAL_REQUIREMENTS: Record<FinialChoiceV3, string> = {
  AUTO: "keep the finial of each archetype exactly as designed",
  NONE: "no finial at all: never a crown, a coronet, a crenellated bar or a cross",
  CORONA:
    "one small open curved coronet with three slender prongs tipped with tiny round dots floating cleanly above at twenty percent height, never a cross and never a mural crown",
  CRUZ:
    "one small clean traditional cross floating centered cleanly above the monogram in the first and the crowned proposal, never a crown or a coronet",
  ESPUELA: "one open symmetrical curved spur at the foot, never a crown or a cross",
  ANCLA: "one refined symmetrical curved anchor base beneath the horizontal monogram, never a crown or a cross",
};

const CROWN_LEAD: Record<SchoolV3, string> = {
  TRADICIONAL: "monumental intact Roman capitals",
  MONOGRAMA: "monumental intact editorial capitals",
  HERALDICO: "monumental intact lapidary capitals",
  GEOMETRICO: "monumental intact monoline capitals",
};

const SCHOOL_DIRECTIONS: Record<SchoolV3, string> = {
  TRADICIONAL:
    "School TRADICIONAL designs classic Spanish equestrian and Jerez/Seville cattle-ranch Roman typography: noble proportions, firm clean strokes, elegant flared serifs, never coarse or tribal. Keep five distinct letter-tailored compositions: shared-axis monogram exploiting the letters' own stems or diagonals, luxury equestrian-seal single crossing, monumental capitals with floating top finial, intact letters centered inside one symmetrical open horseshoe arch, and an original forged anchor seal (forged stirrup collar, symmetrical spur yoke, or wide single-stroke balanced crescent spanning under all letters).",
  MONOGRAMA:
    "School MONOGRAMA channels haute joaillerie and ultra-clean editorial seal typography: fluid curves, generous breathing air and harmonic proportions with no heavy contour: custom shared-axis curves, single harmonic crossing, clean floating finial, intact letters inside an open oval loop, and an original sculptural seal (continuous sweeping serif ribbon beneath both letters, open teardrop collar, or delicate balanced anchor flourish).",
  HERALDICO:
    "School HERALDICO designs solemn symmetrical lapidary Roman capitals with thin noble framing: classic axis inside a thin open wire escutcheon contour, intertwined capitals flanked by two thin symmetrical classic scrolls, noble monumental capitals with floating 20-percent finial, intact capitals centered inside an open horseshoe with delicate heraldic cartouche outline, and an original lapidary seal (stepped double-scroll bracket, open heraldic lozenge collar, or symmetrical forged anchor cradle spanning cleanly under all letters). Only this school may use \"thin open wire escutcheon contour\" and \"heraldic cartouche outline\". Never solid shields, heavy badges, esports, modern crests, spiky crowns or battlements.",
  GEOMETRICO:
    "School GEOMETRICO designs pure architectural monoline typography: crisp clean angles and modern rhythm without flourishes: shared clean axis inside a thin open circular ring, single geometric crossing inside an open diamond contour, monumental monoline capitals with floating finial, intact capitals inside a symmetrical semicircular horseshoe arch, and an original architectural seal (chamfered U-cradle, open hexagonal collar, beveled datum bracket spanning evenly beneath all letters, or wide uniform geometric arc). Thin open linework only, never a solid plate or filled badge.",
};

const PAIR_ARCHETYPE_LINES = `- ARQ_ASTA_COMPARTIDA: classic shared-axis monogram. Stylized capitals of noble proportion subtly joined through a natural serif, stem or diagonal axis bespoke to these letters, strictly left-to-right, intact letter anatomy, no distortion and no frame unless required by school.
- ARQ_MONOGRAMA_ENLAZADO: classic linked monogram. Proportioned luxury equestrian-seal ligature with at most one single harmonic crossing tailored to these exact letters and generous open counters, intact letters, no pedestal.
- ARQ_CORONA_GANADERA: monumental intact capitals (75% height) with the chosen small fine finial (20% height) floating with clean breathing room above (never glued to the letters or oversized), or clean pure version without finial if NONE.
- ARQ_ARCO_FORJA: classic open horseshoe cradle. Intact clean capitals centered horizontally with generous breathing space inside one fine symmetrical open horseshoe arch, letters never bent, fused or twisted into the curve.
- ARQ_SELLO_ANCLA: original forged anchor seal tailored to these exact initials and school. Invent a grounded, distinctive silhouette with clear breathing air beneath the horizontal monogram (such as a symmetrical forged spur yoke, stirrup collar, double-scroll bracket, chamfered geometric U-cradle, open lozenge/hexagon collar, continuous serif sweep, or wide single-stroke arc spanning evenly under all letters — never a tiny stubby curve under one letter, never a hollow boat, strictly horizontal and never stacked).`;

const SINGLE_ARCHETYPE_LINES: Record<SchoolV3, string> = {
  TRADICIONAL: `- ARQ_ASTA_COMPARTIDA: bold wrought-iron Roman letter integrated with a central forged anchor shaft, flared open forged feet and curved hook terminals (never a bare font letter).
- ARQ_MONOGRAMA_ENLAZADO: forged Spanish ranch letter accented with a sweeping spur-tail flourish at base and welded bridle crossbar.
- ARQ_CORONA_GANADERA: monumental wrought-iron letter with flared open feet beneath an open 3-point or 5-point cattle brand crown with small circular dots.
- ARQ_ARCO_FORJA: forged letter centered cleanly inside an open omega wrought-iron arch with outward flared feet.
- ARQ_SELLO_ANCLA: authentic ranch brand combining the intact letter with a forged stirrup collar, symmetrical spur yoke or wide single-stroke anchor cradle.`,
  MONOGRAMA: `- ARQ_ASTA_COMPARTIDA: monumental editorial letter anchored to one forged vertical shaft with flared curved terminals.
- ARQ_MONOGRAMA_ENLAZADO: luxury jewelry-seal letter joined to a sweeping forged ribbon loop and curved hook flourish.
- ARQ_CORONA_GANADERA: editorial letter beneath a fine 3-point open cattle brand coronet with pearl tips at twenty percent height.
- ARQ_ARCO_FORJA: intact editorial letter centered with generous air inside a vertical oval wrought-iron ring.
- ARQ_SELLO_ANCLA: sculptural editorial seal pairing the letter with a sweeping continuous serif ribbon or open teardrop collar.`,
  HERALDICO: `- ARQ_ASTA_COMPARTIDA: solemn lapidary letter centered inside an austere single-line open escutcheon contour with flared hook feet.
- ARQ_MONOGRAMA_ENLAZADO: noble lapidary letter flanked by two symmetrical forged scrolls inside an open heraldic lozenge.
- ARQ_CORONA_GANADERA: ceremonial lapidary letter beneath a fine 3-point or 5-point open ranch crown floating cleanly above.
- ARQ_ARCO_FORJA: noble lapidary letter centered inside an open symmetrical omega arch with delicate heraldic cartouche outline.
- ARQ_SELLO_ANCLA: lapidary seal pairing the letter with a stepped double-scroll cradle or symmetrical forged anchor collar underneath.`,
  GEOMETRICO: `- ARQ_ASTA_COMPARTIDA: crisp architectural monoline letter crossed or bridged by a forged horizontal datum bar with beveled anvil ends (never a bare font letter).
- ARQ_MONOGRAMA_ENLAZADO: monoline geometric letter anchored with a clean 45-degree chamfered yoke and forged spur-tail terminal.
- ARQ_CORONA_GANADERA: monoline architectural letter beneath an angular 3-point open cattle brand crown with circular tips.
- ARQ_ARCO_FORJA: intact monoline letter centered inside an open semicircular omega arch with outward flared feet.
- ARQ_SELLO_ANCLA: architectural seal framing or cradling the letter with a chamfered geometric U-cradle or open hexagonal wrought-iron collar.`,
};

const SINGLE_SCHOOL_DIRECTIONS: Record<SchoolV3, string> = {
  TRADICIONAL:
    "School TRADICIONAL with one letter channels historic Boletin de la Union de Criadores fighting-bull brands: uniform wrought-iron bar with hand-forged crisp edges, flared open forged feet, curved hook terminals and forged spur-tail flourishes — NEVER sterile bare computer typography.",
  MONOGRAMA:
    "School MONOGRAMA with one letter channels Andalusian equestrian nobility and luxury seal poise: fluid wrought-iron ribbon loops, flared hook terminals and graceful open breathing air — never a bare plain letter.",
  HERALDICO:
    "School HERALDICO with one letter channels solemn Spanish lapidary branding irons: austere single-line open escutcheon outline, symmetrical forged scrolls and balanced noble ironwork. Never solid filled shields, heavy badges or battlements.",
  GEOMETRICO:
    "School GEOMETRICO with one letter channels architectural wrought-iron compass-and-ruler brands: uniform monoline iron bar integrated with datum crossbars, beveled anvil terminals, open hexagonal collars and omega arches with flared tips — never cold plain sans-serif alone.",
};

const SINGLE_LETTER_DIRECTION =
  "\nThis request carries exactly one single solitary capital letter. Design only that one glyph: the mark must never duplicate it, never repeat it and never invent a companion glyph. Every prompt states that the mark is exactly one single solitary capital letter, never duplicated and never repeated twice.";

const ARCHETYPE_ORDER: readonly ArchetypeV3[] = [...V3_ARCHETYPES];

const ARCHITECTURE_LEAD: Record<ArchitectureV3, ArchetypeV3> = {
  MAESTRO_AUTO: "ARQ_ASTA_COMPARTIDA",
  INICIAL_PROTAGONISTA: "ARQ_ASTA_COMPARTIDA",
  LIGADURA_ENLAZADA: "ARQ_MONOGRAMA_ENLAZADO",
  HERRADURA_ARO: "ARQ_ARCO_FORJA",
  SELLO_UN_TRAZO: "ARQ_SELLO_ANCLA",
};

const ARCHITECTURE_BRIEF: Record<ArchitectureV3, string> = {
  MAESTRO_AUTO: "master's choice: the five refined equestrian compositions exactly once",
  INICIAL_PROTAGONISTA: "classic shared natural serif axis with intact left-to-right capitals, never mirrored",
  LIGADURA_ENLAZADA: "clean luxury equestrian-seal monogram with one harmonic crossing, no frame and no pedestal",
  HERRADURA_ARO: "intact capitals centered with generous breathing space inside an open symmetrical horseshoe arch, letters never distorted",
  SELLO_UN_TRAZO: "horizontal left-to-right monogram poised cleanly above a thin symmetrical upward crescent cradle underneath",
};

const SINGLE_ARCHITECTURE_BRIEF: Record<ArchitectureV3, string> = {
  MAESTRO_AUTO: "master's choice: five refined silhouettes of that one solitary capital, each used once",
  INICIAL_PROTAGONISTA: "one solitary intact capital in noble monumental proportion, no second glyph",
  LIGADURA_ENLAZADA: "one solitary capital with a refined proportional flourish, intact anatomy",
  HERRADURA_ARO: "one intact solitary capital centered with clean breathing room inside a symmetrical open horseshoe arch",
  SELLO_UN_TRAZO: "one intact solitary capital poised with air above a thin symmetrical upward crescent cradle",
};

const COMPOSITION_HARD_BANS = [...SOLID_COMPOSITION_BANS, "sports logo", "sans-serif", "king crown"];

const FORBIDDEN_COMPOSITION_PATTERN = new RegExp(`\\b(?:${COMPOSITION_HARD_BANS.map(escapeRegex).join("|")})\\b`, "i");

const GEOMETRY_SIGNAL_PATTERN =
  /\b(?:stem|bar|crossbar|beam|spine|curve|arch|horseshoe|crescent|cradle|handle|bowl|counter|terminal|serif|ligature|axis|weld|welded|interlock|intertwined|woven|thread|crossing|apex|mirror|reflected|diagonal|stepped|ring|rhombus|diamond|lozenge|hexagon|octagon|scroll|escutcheon|cartouche|border|outline|crown|coronet|finial|spur|anchor|cross|stroke|fillet|proportion|bracket|yoke|stirrup|collar|bevel|chamfer|chevron|brace|bridge|flourish)\b/i;

const STROKE_CHARACTER_SPECS: Record<ForgeSessionRequest["strokeCharacter"], string> = {
  FINO: "slender refined uniform iron line weight suitable for engraving and signet jewelry",
  EQUILIBRADO: "classic balanced wrought-iron bar thickness with generous open negative space",
  ROBUSTO: "bold heavy hand-forged branding iron bar weight, wide anti-blur spacing for hot-iron cattle branding",
};

const PROFILE_AESTHETIC_SPECS: Record<ForgeSessionRequest["profile"], string> = {
  GANADERIA_BRAVA:
    "austere historic Andalusian and Salamancan fighting-bull ranch iron, utilitarian dignity, wide anti-blur spacing",
  YEGUADA_PRE: "noble Spanish Purebred PRE horse stud brand, poised graceful curves and stately vertical proportion",
  NOVILLERO:
    "iconic contemporary torero personal emblem, crisp unmistakable silhouette optimized for gold embroidery on capote and polo",
  PARTICULAR:
    "timeless Spanish family estate brand mark, balanced elegance suited for signet ring, leather stamping and letterhead",
};

function directorSystem(school: SchoolV3, hasReference = false, single = false): string {
  return `You are the master creative director of MI HIERRO, an authentic Spanish ganaderia cattle branding iron workshop inspired by historic Boletin de la Union de Criadores and RUCTL/UCTL catalogs (hierro ganadero forjado en pletina de yunque). Design bespoke, unforgettable, wrought-iron silhouettes first and only then write the prompt for the raster engine.
Answer with one strict JSON object: {"anatomyBrief":"...","prompts":[{"archetype":"...","weldBlueprint":"...","fabricationCheck":"...","clientReasonEs":"...","prompt":"..."}]}
anatomyBrief: one or two sentences analysing the exact anatomy of ${single ? "the single requested capital (its stems, curves, diagonals and natural proportions)" : "the requested initials (vertical stems, open curves, diagonals and clean horizontal spacing)"} and how the client profile, use case, school, architecture, finial, stroke character and workshop note shape the forged piece.
Return exactly five prompts, one per archetype, each used once: ${V3_ARCHETYPES.join(", ")}.
Each prompt is 28 to 48 English words. Open every prompt with the given style anchor, then spend twenty to thirty words exclusively on ${single ? "authentic forged ironwork features integrating that intact capital (flared open forged feet, curved hook terminals, forged spur-tail flourish, open omega arch, central anchor shaft or noble finial)" : "the welded structural architecture, authentic wrought-iron character (uniform monoline wrought-iron bar with hand-forged crisp edges, flared open feet, curved hook terminals, omega arches, or spur-tail flourishes) and letter hierarchy"}.
Five proposals must be five radically different ${single ? "authentic Spanish branding iron silhouettes — never bare naked typography and never two similar plain letters" : "bespoke wrought-iron brand compositions — never plain separated computer fonts and never five copies of one layout"}:
${single ? SINGLE_ARCHETYPE_LINES[school] : PAIR_ARCHETYPE_LINES}
${single ? SINGLE_SCHOOL_DIRECTIONS[school] : SCHOOL_DIRECTIONS[school]}
The school direction guides the ironwork finish while keeping each archetype distinct and authentic to Spanish ranching tradition.
SACRED LETTER ANATOMY AND ONE ELEGANT GESTURE: study the exact shapes of the requested letters in anatomyBrief (diagonals, stems, loops, openings) and craft five genuinely original, letter-specific blacksmith architectures instead of cold sterile minimalist typography. Every capital must always preserve its unmistakable silhouette without distorting, twisting, coiling or amputating any letter stem — give the mark ranch character through authentic welded joints, flared open forged feet, curved hook terminals, forged spur-tail flourishes, open omega arches with flared feet, and central anchor shafts with generous white breathing space.
VETO ON RUNIC, FORKED OR VERTICAL STACKING: no forked tips, no split Y-shaped serifs, no runic/tribal spikes, no distorted or amputated letterforms, no vertical stacking, no inverted anchor hooks.
${single ? "FORBIDDEN COMPOSITION: drawing the capital twice, doubling it into a repeated or mirrored glyph, or seating it on top of a solid pedestal. The mark holds one single intact glyph. Never a solid filled shield, heavy badge, esports logo, modern crest, spiky crown, king crown or battlements." : "FORBIDDEN COMPOSITION: letters stacked vertically or distorted into weird hooks, or repeated plain baseline pedestals. Never place adjacent capitals over a repeated heavy baseline. Never a solid filled shield, heavy badge, esports logo, modern crest, spiky crown, king crown or battlements."}
weldBlueprint: the clean structural arrangement in one Spanish sentence, for example ${single ? "inicial única de anatomía intacta centrada con aire en su herradura simétrica o sobre media luna ascendente" : "iniciales intactas unidas por una serifa natural, ligadura de sello ecuestre con un único cruce, o centradas con respiro dentro de una herradura clásica"}.
fabricationCheck: confirm real buildability for the requested use case (clean open counters for FORJA_FISICA, crisp legibility at fourteen millimetres for JOYERIA_SELLO, firm clean strokes for BORDADO_CAPOTE and MARROQUINERIA).
clientReasonEs: one authentic Spanish sentence explaining why that specific composition suits what the client asked for; never mention stacked vertical structures.${single ? " Write 'inicial única' and never its plural." : ""}
When the client fixed an architecture, keep all five silhouettes distinct in proportion, linkage and balance inside that choice. When the client fixed a finial, honour it in the crowned proposal without cloning the same top five times.
Keep these canonical requirements: ${CANON_DIRECTIVES.map((directive) => directive.en).join(" ")}
Never write these words or concepts: ${CANON_PROMPT_BANS.join(", ")}. The two controlled heraldic phrases in the school direction are the only exception, and only for HERALDICO.
When the finial is CORONA always write "${CROWN_CLAUSE}" and, when the client did not ask for a cross, add "no cross". Never spiky crown, king crown or battlements.
The client finial is absolute and overrides the school ornament: a CRUZ means one small clean traditional cross floating cleanly centered above the monogram in the first and the crowned proposal and never a crown or a coronet; a CORONA means the small open curved coronet with three slender prongs tipped with tiny round dots floating cleanly above and never a cross; NONE means no crown, no cross and no crenellated bar. Never a mural crown, crenellation, castle, turret, comb, rampart or broken asymmetric frame.
Proportions and refined geometry: ${single ? "the capital is monumental, filling roughly seventy-five percent of the height" : "the capitals are monumental and intact, filling roughly seventy-five percent of the height"}, and any crown is ornament only, a small fine three-prong coronet with tiny dots at twenty percent of the monogram height floating cleanly above with white air, matching the clean stroke weight, never oversized and never glued onto the letters. In ARQ_ARCO_FORJA the intact letters rest centered with generous breathing space inside one fine symmetrical open horseshoe arch, never twisted or fused into the curve. In ARQ_SELLO_ANCLA keep the letters strictly upright and horizontal left-to-right, and invent an original, balanced lower seal or collar tailored to this school and these exact letters (such as a forged spur yoke, stirrup collar, double-scroll bracket, chamfered geometric U-cradle, open lozenge/hexagon collar, continuous serif sweep, or wide single-stroke crescent spanning cleanly under all letters with clear white air gap — never a hollow boat, never tiny under one leg, never stacked vertically and never split by an inverted hook).
Never write mirrored, backwards, inverted or reversed letters: every capital stands upright, faces right and reads strictly left-to-right.
Never mention names, places, animals, bull heads, horns, bullfighters, textures, grids, catalogue numbers or extra lettering. Do not describe colour beyond black and white.${single ? SINGLE_LETTER_DIRECTION : ""}${hasReference ? `\n${REFERENCE_CLAUSE}` : ""}`;
}

function wordCount(value: string): number {
  return value.trim().split(/\s+/).filter(Boolean).length;
}

const SHORT_PROMPT_PADDING = "open counters, clean refined silhouette.";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function fitAcceptedBudget(prompt: string): string | null {
  const grown =
    wordCount(prompt) < MIN_ACCEPTED_PROMPT_WORDS
      ? `${prompt.replace(/[.!?]$/, "")}, ${SHORT_PROMPT_PADDING}`
      : prompt;
  const words = wordCount(grown);
  if (words < MIN_ACCEPTED_PROMPT_WORDS || words > MAX_TOLERATED_PROMPT_WORDS) return null;
  return grown;
}

function orderedArchetypes(request: ForgeSessionRequest): ArchetypeV3[] {
  const lead = ARCHITECTURE_LEAD[request.architecture];
  if (!lead || request.architecture === "MAESTRO_AUTO") return [...ARCHETYPE_ORDER];
  return [lead, ...ARCHETYPE_ORDER.filter((archetype) => archetype !== lead)];
}

function crownedGeometry(school: SchoolV3, finial: ReturnType<typeof resolveFinial>): string {
  const lead = CROWN_LEAD[school];
  switch (finial) {
    case "CRUZ":
      return `${lead}, ${CROSS_FINIAL_CLAUSE_EN}, clean flat base`;
    case "ESPUELA":
      return `${lead} above an open symmetrical curved spur base, clean silhouette`;
    case "ANCLA":
      return `${lead} over a refined symmetrical curved anchor base, clean silhouette`;
    case "CORONA":
      return `${lead}, ${CROWN_SCALE_GEOMETRY}`;
    default:
      return `${lead}, generous open counters, pure silhouette, no crown or cross`;
  }
}

function fallbackGeometry(request: ForgeSessionRequest, archetype: ArchetypeV3): string {
  if (isSingleLetter(request.initials)) {
    return singleLetterClause(archetype, request.initials, request.finial, request.school);
  }
  if (archetype === "ARQ_CORONA_GANADERA") {
    return crownedGeometry(request.school, resolveFinial(archetype, request.finial));
  }
  return SCHOOL_GEOMETRIES[request.school][archetype].clauseEn;
}

function withCrossFinial(geometry: string, initials: string, school: SchoolV3): string {
  const full = `${geometry}, ${CROSS_FINIAL_CLAUSE_EN}`;
  if (wordCount(`${styleAnchor(initials, school)}, ${full}`) <= MAX_PROMPT_WORDS) return full;
  return `${geometry}, ${CROSS_FINIAL_SHORT_CLAUSE_EN}`;
}

function finialGeometry(
  request: ForgeSessionRequest,
  archetype: ArchetypeV3,
  geometry: string,
  index: number,
): string {
  const needsCross = request.finial === "CRUZ" && (index === 0 || archetype === "ARQ_CORONA_GANADERA");
  if (!needsCross || /\bcross\b/i.test(geometry)) return geometry;
  return withCrossFinial(geometry, request.initials, request.school);
}

function scrubBans(prompt: string): string {
  let clean = prompt;
  for (const term of CANON_BLACKLIST) {
    const pattern = new RegExp(escapeRegex(term), "gi");
    clean = clean.replace(pattern, "refined clean geometry");
  }
  return clean;
}

function assembleFallback(request: ForgeSessionRequest, archetype: ArchetypeV3, index: number): string {
  const geometry = finialGeometry(request, archetype, fallbackGeometry(request, archetype), index);
  const prompt = `${styleAnchor(request.initials, request.school)}, ${geometry}.`;
  return scrubBans(prompt.replace(/\s+/g, " ").trim());
}

function sanitizeField(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function initialsPattern(initials: string): RegExp {
  return new RegExp(`(?:^|[^A-Za-z])"?${escapeRegex(initials)}"?(?![A-Za-z])`, "i");
}

function hasInitials(prompt: string, initials: string): boolean {
  return initialsPattern(initials).test(prompt);
}

function quoteInitials(prompt: string, initials: string): string {
  if (prompt.includes(`"${initials}"`)) return prompt;
  const bare = new RegExp(`"?(?<![A-Za-z])${escapeRegex(initials)}"?(?![A-Za-z])`, "i");
  return prompt.replace(bare, `"${initials}"`);
}

function ensureStyleAnchor(prompt: string, initials: string, school: SchoolV3): string {
  if (/#000000/i.test(prompt) && /#ffffff/i.test(prompt)) return prompt;
  if (/^spanish/i.test(prompt)) {
    return `${prompt.replace(/[.\s]+$/, "")}, solid flat black #000000 on pure white #FFFFFF, uniform clean stroke`;
  }
  return `${styleAnchor(initials, school)}, ${prompt}`;
}

function finalizePrompt(prompt: string): string {
  const trimmed = prompt.replace(/\s+/g, " ").replace(/[,\s]+$/, "").trim();
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function carriesGeometry(prompt: string, initials: string, school: SchoolV3): boolean {
  const body = prompt.split(styleAnchor(initials, school)).join(" ");
  return GEOMETRY_SIGNAL_PATTERN.test(body);
}

function anatomyFromLetters(initials: string): string {
  return describeInitialsAnatomy(initials);
}

function composeDirectorContents(input: DirectorInput): string {
  const { request, sanitizedNote } = input;
  const hasReference = Boolean(input.referenceImage);
  const single = isSingleLetter(request.initials);
  const briefs = single ? SINGLE_ARCHITECTURE_BRIEF : ARCHITECTURE_BRIEF;
  const architecture = `${request.architecture}: ${briefs[request.architecture]}.`;
  const singleBrief = single
    ? `\nSingle letter mode: the mark is exactly one single solitary capital letter "${request.initials}". Every prompt states exactly one single solitary capital letter "${request.initials}", never duplicated and never repeated twice. Design only that one glyph, never a second glyph and never a repeated glyph.`
    : "";
  const note = sanitizedNote.note
    ? `Sanitised workshop note: ${sanitizedNote.note}. Geometry hints: ${sanitizedNote.hints.join("; ") || "none"}.`
    : "Sanitised workshop note: none.";
  return `${directorSystem(request.school, hasReference, single)}

Finial requirement: ${FINIAL_REQUIREMENTS[request.finial]}
Initials: "${request.initials}"
Profile: ${request.profile} (${PROFILE_AESTHETIC_SPECS[request.profile]})
Use case: ${request.useCase}
School: ${request.school}
Architecture: ${architecture}
Finial: ${request.finial}
Stroke character: ${request.strokeCharacter} (${STROKE_CHARACTER_SPECS[request.strokeCharacter]})
${note}
Anatomy seed: ${anatomyFromLetters(request.initials)}
Canon brief: ${canonBrief(request.profile)}
Fabrication target: ${USE_CASE_FABRICATION[request.useCase]}
Open every prompt with this anchor, initials inside the quotes: ${styleAnchor(request.initials, request.school)}
${singleBrief}
Blacksmith note adapted: ${sanitizedNote.adapted ? "yes" : "no"}`;
}

interface GeminiDirection {
  anatomyBrief: string;
  proposals: Array<{
    archetype: ArchetypeV3;
    weldBlueprint: string;
    fabricationCheck: string;
    clientReasonEs: string;
    prompt: string;
  }>;
}

interface DirectorDiagnostics {
  failures: string[];
  rejections: string[];
}

class DirectorParseError extends Error {
  readonly reason: string;

  constructor(reason: string) {
    super(reason);
    this.name = "DirectorParseError";
    this.reason = reason;
  }
}

function coerceDirection(raw: unknown): GeminiDirection | null {
  if (!raw || typeof raw !== "object") return null;
  const source = raw as { anatomyBrief?: unknown; prompts?: unknown };
  if (!Array.isArray(source.prompts)) return null;
  const seen = new Set<ArchetypeV3>();
  const proposals: GeminiDirection["proposals"] = [];
  for (const item of source.prompts) {
    if (!item || typeof item !== "object") continue;
    const candidate = item as Record<string, unknown>;
    if (typeof candidate.archetype !== "string") continue;
    const archetype = candidate.archetype as ArchetypeV3;
    if (!V3_ARCHETYPES.includes(archetype) || seen.has(archetype)) continue;
    if (typeof candidate.prompt !== "string") continue;
    seen.add(archetype);
    proposals.push({
      archetype,
      weldBlueprint: sanitizeField(candidate.weldBlueprint, 320),
      fabricationCheck: sanitizeField(candidate.fabricationCheck, 320),
      clientReasonEs: sanitizeField(candidate.clientReasonEs, 200),
      prompt: candidate.prompt,
    });
  }
  if (proposals.length === 0) return null;
  return { anatomyBrief: sanitizeField(source.anatomyBrief, 600), proposals };
}

function fabricationCheckFor(request: ForgeSessionRequest, archetype: ArchetypeV3): string {
  const joint = isSingleLetter(request.initials)
    ? singleLetterFabrication(archetype, request.school)
    : WELD_ARCHITECTURES[archetype].fabricationEn;
  return `${USE_CASE_FABRICATION[request.useCase]}; ${joint}`;
}

function fallbackProposal(request: ForgeSessionRequest, archetype: ArchetypeV3, index: number): StructuralPrompt {
  const weld = WELD_ARCHITECTURES[archetype];
  const single = isSingleLetter(request.initials);
  return {
    archetype,
    prompt: assembleFallback(request, archetype, index),
    weldBlueprint: single
      ? singleLetterBlueprint(archetype, request.finial, request.school)
      : weld.blueprintEs,
    fabricationCheck: fabricationCheckFor(request, archetype),
    clientReasonEs:
      proposalReasonFor(
        archetype,
        request.finial,
        request.initials,
        clientReasonFor(archetype, request.finial),
        request.school,
      ) ?? clientReasonFor(archetype, request.finial),
  };
}

export function buildFallbackDirector(input: DirectorInput): DirectorResult {
  const prompts = orderedArchetypes(input.request).map((archetype, index) =>
    fallbackProposal(input.request, archetype, index),
  );
  return {
    prompts,
    source: "fallback",
    adaptedNote: input.sanitizedNote.adapted,
    model: "fallback-deterministic",
    anatomyBrief: anatomyFromLetters(input.request.initials),
    geminiProposals: 0,
    fallbackProposals: prompts.length,
  };
}

function directorModels(): string[] {
  const configured =
    process.env.GEMINI_DIRECTOR_MODEL?.trim() ||
    process.env.GEMINI_MODEL?.trim() ||
    DEFAULT_DIRECTOR_MODEL;
  return [...new Set([configured, ...DIRECTOR_FALLBACK_CHAIN])];
}

export function geminiApiKey(): string | null {
  const value =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  return value?.trim() || null;
}

export function thinkingBudgetFor(model: string): number | null {
  if (!/gemini-2\.5/i.test(model)) return null;
  return /flash-lite/i.test(model) ? DIRECTOR_LITE_THINKING_BUDGET : DIRECTOR_THINKING_BUDGET;
}

function stripMarkdownFence(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return (fenced ? fenced[1] : text).trim();
}

function directorContents(input: DirectorInput): string | Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> {
  const text = composeDirectorContents(input);
  if (!input.referenceImage) return text;
  return [
    { text },
    { inlineData: { mimeType: input.referenceImage.mimeType, data: input.referenceImage.dataBase64 } },
  ];
}

async function requestDirection(apiKey: string, model: string, input: DirectorInput): Promise<string> {
  const client = new GoogleGenAI({ apiKey });
  const thinkingBudget = thinkingBudgetFor(model);
  const response = await client.models.generateContent({
    model,
    contents: directorContents(input),
    config: {
      responseMimeType: "application/json",
      temperature: DIRECTOR_TEMPERATURE,
      maxOutputTokens: DIRECTOR_MAX_OUTPUT_TOKENS,
      abortSignal: AbortSignal.timeout(DIRECTOR_TIMEOUT_MS),
      ...(thinkingBudget === null ? {} : { thinkingConfig: { thinkingBudget } }),
    },
  });
  return response.text ?? "";
}

function parseDirection(text: string): GeminiDirection {
  const body = stripMarkdownFence(text);
  if (!body) throw new DirectorParseError("empty_response");
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end <= start) throw new DirectorParseError("json_parse_error:no_object");
  let parsed: unknown;
  try {
    parsed = JSON.parse(body.slice(start, end + 1));
  } catch {
    throw new DirectorParseError("json_parse_error");
  }
  const direction = coerceDirection(parsed);
  if (!direction) throw new DirectorParseError("schema_mismatch");
  return direction;
}

function statusOf(error: unknown): number | null {
  if (!error || typeof error !== "object") return null;
  const record = error as { status?: unknown; statusCode?: unknown; code?: unknown };
  for (const value of [record.status, record.statusCode, record.code]) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && /^\d{3}$/.test(value)) return Number(value);
  }
  return null;
}

function isRetryableDirectorError(error: unknown): boolean {
  const status = statusOf(error);
  return status !== null && DIRECTOR_RETRYABLE_STATUSES.includes(status);
}

function directorRetryBackoffMs(): number {
  const override = process.env.GEMINI_RETRY_BACKOFF_MS;
  if (override !== undefined) {
    const parsed = Number(override);
    if (Number.isFinite(parsed) && parsed >= 0) return parsed;
  }
  return process.env.NODE_ENV === "test" ? 0 : DIRECTOR_RETRY_BACKOFF_MS;
}

async function pauseDirector(ms: number): Promise<void> {
  if (ms <= 0) return;
  await new Promise((resolve) => setTimeout(resolve, ms));
}

function failureReason(error: unknown): string {
  if (error instanceof DirectorParseError) return error.reason;
  if (error instanceof Error) {
    if (error.name === "TimeoutError" || error.name === "AbortError" || /timed?\s*out|abort/i.test(error.message)) {
      return "timeout";
    }
    const status = statusOf(error);
    const message = error.message.replace(/\s+/g, " ").trim();
    if (status) return `http_${status}:${message}`;
    return message ? `sdk_error:${message}` : "sdk_error";
  }
  return "unknown_error";
}

export function redactDirectorReason(value: string): string {
  return value
    .replace(/AIza[0-9A-Za-z\-_]{8,}/g, "[redacted]")
    .replace(/(?:api[-_ ]?key|key|token|authorization|bearer)(?:\s*[=:]\s*|\s+)[A-Za-z0-9._\-]{8,}/gi, "[redacted]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, DIRECTOR_REASON_MAX_LENGTH);
}

function stripNegatedTerms(prompt: string, terms: string): string {
  return prompt.replace(new RegExp(`\\b(?:no|never|without)\\s+(?:a\\s+|an\\s+|the\\s+)?(?:${terms})\\b`, "gi"), "");
}

function mentionsFrame(prompt: string): boolean {
  const constructive = stripNegatedTerms(prompt, "horseshoe|pedestal|plinth");
  return /\b(horseshoe|pedestal|plinth)\b/i.test(constructive);
}

interface ProposalAcceptance {
  prompt: StructuralPrompt | null;
  reason: string;
}

function acceptProposal(
  proposal: GeminiDirection["proposals"][number],
  archetype: ArchetypeV3,
  request: ForgeSessionRequest,
  index: number,
): ProposalAcceptance {
  if (!proposal.weldBlueprint || !proposal.fabricationCheck || !proposal.clientReasonEs) {
    return { prompt: null, reason: "missing_fields" };
  }
  const raw = proposal.prompt.replace(/\s+/g, " ").trim();
  if (!raw) return { prompt: null, reason: "empty_response" };
  if (FORBIDDEN_COMPOSITION_PATTERN.test(raw)) return { prompt: null, reason: "forbidden_composition" };
  const scrubbed = scrubBans(raw);
  if (!hasInitials(scrubbed, request.initials)) return { prompt: null, reason: "initials_missing" };
  if (!carriesGeometry(scrubbed, request.initials, request.school)) return { prompt: null, reason: "no_geometry" };
  const quoted = quoteInitials(scrubbed, request.initials);
  if (isSingleLetter(request.initials)) {
    if (SINGLE_LETTER_FORBIDDEN_PATTERN.test(quoted)) {
      return { prompt: null, reason: "plural_language" };
    }
    if (letterDuplicationPattern(request.initials).test(quoted)) {
      return { prompt: null, reason: "duplicate_letter" };
    }
  }
  const crownedSlot = archetype === "ARQ_CORONA_GANADERA";
  const finialSlot = crownedSlot || index === 0;
  const constructiveCross = stripNegatedTerms(quoted, "cross(?:es)?");
  const constructiveCrown = stripNegatedTerms(quoted, "crown(?:s|ed|ing)?|coronet");
  if (request.finial === "CRUZ" && finialSlot && !/\bcross\b/i.test(constructiveCross)) {
    return { prompt: null, reason: "cross_missing" };
  }
  if (request.finial === "CRUZ" && /\bcrown(?:s|ed|ing)?\b|\bcoronet\b/i.test(constructiveCrown)) {
    return { prompt: null, reason: "crown_conflict" };
  }
  if (request.finial === "CORONA" && finialSlot && /\bcross(?:es)?\b/i.test(constructiveCross)) {
    return { prompt: null, reason: "cross_conflict" };
  }
  if (
    request.finial === "NONE" &&
    finialSlot &&
    (/\bcrown(?:s|ed|ing)?\b|\bcoronet\b/i.test(constructiveCrown) || /\bcross(?:es)?\b/i.test(constructiveCross))
  ) {
    return { prompt: null, reason: "finial_conflict" };
  }
  if (request.finial === "ESPUELA" && crownedSlot && !/\bspur\b/i.test(quoted)) {
    return { prompt: null, reason: "spur_missing" };
  }
  if (request.finial === "ANCLA" && crownedSlot && !/\banchor\b/i.test(quoted)) {
    return { prompt: null, reason: "anchor_missing" };
  }
  if ((request.finial === "AUTO" || request.finial === "CORONA") && crownedSlot && !/three-prong|coronet/i.test(quoted)) {
    return { prompt: null, reason: "crown_missing" };
  }
  if (SIDE_BY_SIDE_PATTERN.test(quoted)) return { prompt: null, reason: "side_by_side" };
  if (archetype !== "ARQ_ARCO_FORJA" && mentionsFrame(quoted)) return { prompt: null, reason: "extra_frame" };
  const fitted = fitAcceptedBudget(
    finalizePrompt(ensureStyleAnchor(quoted, request.initials, request.school)),
  );
  if (!fitted) return { prompt: null, reason: "word_budget" };
  return {
    prompt: {
      archetype,
      prompt: fitted,
      weldBlueprint: proposal.weldBlueprint,
      fabricationCheck: proposal.fabricationCheck,
      clientReasonEs: proposal.clientReasonEs,
    },
    reason: "",
  };
}

function mergeDirection(
  direction: GeminiDirection,
  fallback: DirectorResult,
  input: DirectorInput,
  model: string,
): { result: DirectorResult; rejections: string[] } {
  const byArchetype = new Map(direction.proposals.map((proposal) => [proposal.archetype, proposal]));
  const fallbackByArchetype = new Map(fallback.prompts.map((proposal) => [proposal.archetype, proposal]));
  const archetypes = orderedArchetypes(input.request);
  const prompts: StructuralPrompt[] = [];
  const rejections: string[] = [];
  let geminiProposals = 0;
  let archUsed = false;
  for (const [index, archetype] of archetypes.entries()) {
    const fallbackPrompt = fallbackByArchetype.get(archetype) as StructuralPrompt;
    const source = byArchetype.get(archetype);
    if (!source) {
      rejections.push(`${index}:missing`);
      prompts.push(fallbackPrompt);
      continue;
    }
    const acceptance = acceptProposal(source, archetype, input.request, index);
    if (!acceptance.prompt) {
      rejections.push(`${index}:${acceptance.reason}`);
      prompts.push(fallbackPrompt);
      continue;
    }
    const involvesArch = mentionsFrame(acceptance.prompt.prompt);
    if (involvesArch && archUsed && archetype !== "ARQ_ARCO_FORJA") {
      rejections.push(`${index}:duplicate_arch`);
      prompts.push(fallbackPrompt);
      continue;
    }
    archUsed = archUsed || involvesArch;
    prompts.push(acceptance.prompt);
    geminiProposals += 1;
  }
  return {
    result: {
      prompts,
      source: geminiProposals === archetypes.length ? "gemini" : "fallback",
      adaptedNote: input.sanitizedNote.adapted,
      model,
      anatomyBrief: direction.anatomyBrief || fallback.anatomyBrief,
      geminiProposals,
      fallbackProposals: archetypes.length - geminiProposals,
    },
    rejections,
  };
}

function logDirection(result: DirectorResult, diagnostics: DirectorDiagnostics, hasReference = false): void {
  const fields = [
    `[forge-director] model=${result.model}`,
    `gemini=${result.geminiProposals}`,
    `fallback=${result.fallbackProposals}`,
    `source=${result.source}`,
    `hasRef=${hasReference ? 1 : 0}`,
  ];
  if (result.fallbackProposals > 0) fields.push(`rejected=${diagnostics.rejections.length}`);
  if (diagnostics.failures.length > 0) {
    fields.push(`modelErrors=${redactDirectorReason(diagnostics.failures.join(" | "))}`);
  }
  if (diagnostics.rejections.length > 0) {
    fields.push(`rejectedReasons=${redactDirectorReason(diagnostics.rejections.join(", "))}`);
  }
  console.info(fields.join(" "));
}

export async function directStructures(input: DirectorInput): Promise<DirectorResult> {
  const fallback = buildFallbackDirector(input);
  const diagnostics: DirectorDiagnostics = { failures: [], rejections: [] };
  const hasReference = Boolean(input.referenceImage);
  const apiKey = geminiApiKey();
  if (!apiKey) {
    diagnostics.failures.push("missing_api_key");
    logDirection(fallback, diagnostics, hasReference);
    return fallback;
  }

  for (const model of directorModels()) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const text = await requestDirection(apiKey, model, input);
        const direction = parseDirection(text);
        const merged = mergeDirection(direction, fallback, input, model);
        diagnostics.rejections = merged.rejections;
        logDirection(merged.result, diagnostics, hasReference);
        return merged.result;
      } catch (error) {
        const willRetry = isRetryableDirectorError(error) && attempt === 0;
        diagnostics.failures.push(`${model}:${failureReason(error)}${willRetry ? " (retry)" : ""}`);
        if (!willRetry) break;
        await pauseDirector(directorRetryBackoffMs());
      }
    }
  }

  logDirection(fallback, diagnostics, hasReference);
  return fallback;
}
