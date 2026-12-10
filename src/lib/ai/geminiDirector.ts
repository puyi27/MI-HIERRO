import { GoogleGenAI } from "@google/genai";
import {
  CANON_BLACKLIST,
  CANON_DIRECTIVES,
  CANON_PROMPT_BANS,
  CROSS_FINIAL_CLAUSE_EN,
  CROSS_FINIAL_SHORT_CLAUSE_EN,
  RECRAFT_V4_POSITIVE_VOCABULARY,
  SCHOOL_GEOMETRIES,
  SIDE_BY_SIDE_PATTERN,
  SINGLE_LETTER_FORBIDDEN_PATTERN,
  SOLID_COMPOSITION_BANS,
  USE_CASE_FABRICATION,
  WELD_ARCHITECTURES,
  archetypeLabelFor,
  buildInitialsForgeDirective,
  canonBrief,
  clientReasonFor,
  describeInitialsAnatomy,
  frameAllowedFor,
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
  title?: string;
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
  explorationSeed?: string | null;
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
export const MAX_PROMPT_WORDS = 68;
export const MIN_ACCEPTED_PROMPT_WORDS = 28;
export const MAX_ACCEPTED_PROMPT_WORDS = 68;
export const MAX_TOLERATED_PROMPT_WORDS = 68;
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
export const DIRECTOR_TEMPERATURE = 0.55;
export const DIRECTOR_MAX_OUTPUT_TOKENS = 4096;
export const DIRECTOR_TIMEOUT_MS = 18000;
export const DIRECTOR_THINKING_BUDGET = 512;
export const DIRECTOR_LITE_THINKING_BUDGET = 0;
export const DIRECTOR_REASON_MAX_LENGTH = 160;

const CROWN_CLAUSE = "open three-prong livestock crown with bold circular forged pearl tips";

const CROWN_SCALE_GEOMETRY =
  "open three-prong livestock crown with bold circular forged pearl tips above, ample air";

const REFERENCE_CLAUSE =
  "The client attached one reference photo or sketch. Read only its formal and structural DNA: stroke weight, proportions, the energy of a hand sketch, serif type, vertical and horizontal balance, and the style of any arch or base. Ignore every foreign initial in that image and design strictly the requested initials. Respect the chosen finial and the taurine canon. Never trace, copy or imitate a registered brand or its letters, and never import textures, photographs, 3D shading or backgrounds from the image.";

const FINIAL_REQUIREMENTS: Record<FinialChoiceV3, string> = {
  AUTO: "keep the canonical finial of each archetype (open three-prong livestock crown with bold circular pearl tips only on ARQ_CORONA_GANADERA)",
  NONE: "omit all top crowns, crosses and finials completely; keep ARQ_CORONA_GANADERA as pure monumental capitals with flared anvil feet",
  CORONA:
    "crown ARQ_CORONA_GANADERA with an open three-prong livestock crown with bold circular forged pearl tips floating 10-14% above cleanly welded capitals; never draw a mural crown, pointed king crown or cross",
  CRUZ:
    "crown the first and ARQ_CORONA_GANADERA proposal with a clean forged cross apex floating centered above; never draw a crown, coronet or diadem",
  ESPUELA: "weld a symmetrical open curved spur yoke onto the foot of the monogram, keeping top area open without crown or cross",
  ANCLA: "continue the central axis or base into an open symmetrical two-prong anchor underneath, keeping top area open without crown or cross",
};

const CROWN_LEAD: Record<SchoolV3, string> = {
  TRADICIONAL: "unframed monumental flat-bar Roman ranch capitals with flared anvil feet",
  MONOGRAMA: "unframed sturdy PRE stud cattle-iron capitals with flared anvil feet",
  HERALDICO: "unframed solemn flat-bar lapidary capitals with forged anvil feet",
  GEOMETRICO: "unframed bold compass-and-ruler capitals with blunt flared wedge ends",
};

const SCHOOL_DIRECTIONS: Record<SchoolV3, string> = {
  TRADICIONAL:
    "School TRADICIONAL channels historic Andalusian and Salamancan ganadería brava irons (Miura, Vistahermosa, Domecq, Murube, Boletin RUCTL): heavy uniform flat-bar wrought iron built for plaza de tientas and dehesa heat, hammer-flared anvil feet, wide anti-blotch interior air, unframed silhouettes on 4 slots and one symmetrical open omega horseshoe arch only on ARQ_ARCO_FORJA.",
  MONOGRAMA:
    "School MONOGRAMA channels noble Jerez PRE horse stud cattle irons (Yeguada de la Cartuja heritage): sturdy uniform wrought-iron bar with taut equestrian ligatures, crisp flared anvil feet and generous counter spacing, unframed on 4 slots and bold open vertical oval iron arch only on ARQ_ARCO_FORJA.",
  HERALDICO:
    "School HERALDICO channels solemn Spanish rural manor and dehesa cattle irons: authoritative upright flat-bar lapidary capitals with hammer-flared anvil terminals and clear anti-blotch spacing; at most 1 slot (ARQ_ARCO_FORJA) carries one open heraldic iron cartouche outline while the other 4 remain unframed.",
  GEOMETRICO:
    "School GEOMETRICO channels bold contemporary Spanish casta cattle irons: clean compass-and-ruler flat-bar wrought iron with uniform bar weight, blunt flared wedge ends and solid architectural clarity, unframed on 4 slots and semicircular open omega horseshoe arch only on ARQ_ARCO_FORJA.",
};

const PAIR_ARCHETYPE_LINES = `- ARQ_ASTA_COMPARTIDA (Monograma de asta o faja): sturdy flat-bar cattle iron uniting both capitals via one genuine shared stem or welded horizontal belt bar with flared anvil feet and zero enclosing frames.
- ARQ_MONOGRAMA_ENLAZADO (Interpretación de campo y tienta): authentic Spanish blacksmith ligature directly translating the client's blacksmithNote, profile and useCase via heavy lower forged bridge or dorsal tangency while keeping curved letters intact.
- ARQ_CORONA_GANADERA (Hierro con remate ganadero): tangentially welded flat-bar capitals crowned above by an open three-prong livestock crown with bold circular forged pearl tips or full-thickness forged ranch cross (when NONE, pure monumental anvil balance).
- ARQ_ARCO_FORJA (Herradura o arco abierto): ONLY slot using an open enclosure — symmetrical open omega horseshoe arch or crisp open heraldic wrought-iron arch framing the welded capitals with generous white air.
- ARQ_SELLO_ANCLA (Base de yunque o estribo): unframed cattle-iron seal resting lower limbs cleanly onto a sturdy flat horizontal anvil plinth, forged vaquero stirrup yoke, or bold forged spur-tail sweep (never a nautical ship anchor; crescent cradle ONLY if requested).`;

const SINGLE_ARCHETYPE_LINES: Record<SchoolV3, string> = {
  TRADICIONAL: `- ARQ_ASTA_COMPARTIDA (Inicial exenta de forja): solitary upright Roman Spanish ranch letter forged in heavy uniform flat-bar iron with hammer-flared anvil feet and zero piercing bars.
- ARQ_MONOGRAMA_ENLAZADO (Inicial en sello abierto): solitary letter translating blacksmithNote and profile framed cleanly inside one heavy open C-curved wrought-iron seal collar with generous white air.
- ARQ_CORONA_GANADERA (Inicial coronada o con cruz): monumental flat-bar letter obeying the chosen finial above — open three-prong livestock crown with bold circular pearl tips or robust forged ranch cross matching full bar thickness.
- ARQ_ARCO_FORJA (Inicial en herradura abierta): solitary capital centered with generous breathing air inside one symmetrical open omega horseshoe arch of uniform bar thickness.
- ARQ_SELLO_ANCLA (Inicial sobre anclaje de yunque): intact solitary letter welded solidly onto a sturdy flat horizontal forged anvil plinth or stylized vaquero stirrup base underneath without duplicating the letter.`,
  MONOGRAMA: `- ARQ_ASTA_COMPARTIDA (Inicial exenta de forja): sturdy solitary Spanish PRE letter forged in uniform flat-bar iron with hammer-flared anvil feet and wide clearance.
- ARQ_MONOGRAMA_ENLAZADO (Inicial en sello abierto): PRE equestrian single-letter iron translating blacksmithNote and profile inside one open elliptical wrought-iron seal collar of uniform bar weight.
- ARQ_CORONA_GANADERA (Inicial coronada o con cruz): sturdy upright stud letter obeying finial above — open three-prong pearl crown or robust forged cross matching full stroke weight.
- ARQ_ARCO_FORJA (Inicial en herradura abierta): solitary PRE capital framed with wide space inside one open omega horseshoe iron arch with flared anvil feet.
- ARQ_SELLO_ANCLA (Inicial sobre anclaje de yunque): equestrian single-letter iron welded solidly onto a forged horizontal vaquero stirrup or flat anvil plinth underneath.`,
  HERALDICO: `- ARQ_ASTA_COMPARTIDA (Inicial exenta de forja): solemn unframed lapidary Spanish cattle letter forged in heavy uniform flat-bar iron with flared anvil terminals.
- ARQ_MONOGRAMA_ENLAZADO (Inicial en sello abierto): rural manor single letter translating blacksmithNote and profile inside one crisp open architectural iron seal contour with wide white space.
- ARQ_CORONA_GANADERA (Inicial coronada o con cruz): ceremonial lapidary letter obeying the chosen finial above — open three-prong crown or robust forged cross-potent matching full stem thickness.
- ARQ_ARCO_FORJA (Inicial en herradura abierta): solitary lapidary letter centered cleanly inside one symmetrical open omega horseshoe arch with outward flared feet.
- ARQ_SELLO_ANCLA (Inicial sobre anclaje de yunque): solemn flat-bar cattle iron welded solidly onto a sturdy horizontal forged anvil plinth underneath.`,
  GEOMETRICO: `- ARQ_ASTA_COMPARTIDA (Inicial exenta de forja): bold contemporary Spanish casta single letter forged in uniform bar thickness with blunt flared wedge ends.
- ARQ_MONOGRAMA_ENLAZADO (Inicial en sello abierto): architectural single-letter iron translating blacksmithNote inside one open circular compass-built collar of uniform flat-bar weight.
- ARQ_CORONA_GANADERA (Inicial coronada o con cruz): clean modular single letter obeying the chosen finial above — triple-disc livestock crown or robust orthogonal forged cross matching full stem bar width.
- ARQ_ARCO_FORJA (Inicial en herradura abierta): solitary geometric letter centered inside one semicircular open omega horseshoe arch with square anvil feet.
- ARQ_SELLO_ANCLA (Inicial sobre anclaje de yunque): bold minimalist flat-bar seal resting cleanly onto a flat horizontal anvil plinth or forged vaquero stirrup yoke below.`,
};

const SINGLE_SCHOOL_DIRECTIONS: Record<SchoolV3, string> = {
  TRADICIONAL:
    "School TRADICIONAL with one letter channels historic Boletin RUCTL fighting-bull irons: bold uniform flat-bar wrought iron built for plaza de tientas, hammer-flared anvil feet, heavy spur-hook terminals and open interior clearance — NEVER thin hairline typography, fashion monograms or nautical anchors.",
  MONOGRAMA:
    "School MONOGRAMA with one letter channels Andalusian PRE horse stud cattle irons: sturdy uniform wrought-iron bar, flared anvil terminals and clean field clearance — NEVER fashion-house delicate calligraphy or winery seals.",
  HERALDICO:
    "School HERALDICO with one letter channels solemn Spanish rural manor branding irons: authoritative uniform flat-bar lapidary capitals, flared anvil feet and generous counter clearance — NEVER heavy sports shields, wine labels or ship anchors.",
  GEOMETRICO:
    "School GEOMETRICO with one letter channels bold flat-bar Spanish casta irons built by compass and ruler: uniform thick bar weight, blunt flared wedge ends and omega horseshoe collars — NEVER thin minimalist tech icons or fashion monograms.",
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

const NEGATIVE_WORD_PATTERN = /\b(?:no|not|without|never|zero|avoid|none)\b/i;

const WESTERN_OR_CORPORATE_PATTERN =
  /\b(?:diamond|rafter|box\s+frame|lone\s+star|cowboy|lazy|tumbling|crazy|reverse|mirrored|stacked|hexagon|registered|trademark|sports\s+shield|crest\s+shield|nautical|ship\s+anchor|wine\s+label|fashion\s+logo|hairline|calligraphy)\b/i;

const SCHOOL_EXAMPLES: Record<SchoolV3, string> = {
  TRADICIONAL: `Positive raster art-direction exemplars for TRADICIONAL (32-64 words, heavy Spanish fighting-bull iron, 0 negative words):
- PL Ligature: "Bold heavy flat-bar Spanish fighting-bull cattle brand monogram in solid #000000 ink centered on pure #FFFFFF white background featuring uppercase letters "P" and "L" reading strictly left to right, sturdy blacksmith wrought-iron ligature joined by a welded mid-height belt bar with hammer-flared anvil feet and generous counter air."
- CE Campo: "Bold heavy flat-bar Spanish fighting-bull cattle brand monogram in solid #000000 ink centered on pure #FFFFFF white background featuring uppercase letters "C" and "E" reading strictly left to right, authentic Andalusian cattle iron grounding lower forged limbs into a sturdy horizontal anvil plinth with open white air."`,
  MONOGRAMA: `Positive raster art-direction exemplars for MONOGRAMA (32-64 words, Jerez equestrian stud iron, 0 negative words):
- RJ Equine: "Sturdy Andalusian PRE horse stud cattle-iron monogram forged in bold uniform wrought-iron bar in solid #000000 ink centered on pure #FFFFFF white background featuring uppercase letters "R" and "J" reading strictly left to right, joined firmly via an ascending spur-bridge weld with hammer-flared anvil terminals."`,
  HERALDICO: `Positive raster art-direction exemplars for HERALDICO (32-64 words, open heraldic contour ONLY on ARQ_ARCO_FORJA):
- AV Cartouche: "Authoritative Spanish rural manor cattle-iron monogram forged in solid uniform lapidary wrought-iron bar in solid #000000 ink centered on pure #FFFFFF white background featuring uppercase letters "A" and "V" reading strictly left to right, solemn flat-bar capitals centered inside one crisp open heraldic cartouche outline."`,
  GEOMETRICO: `Positive raster art-direction exemplars for GEOMETRICO (32-64 words, bold flat-bar Spanish casta iron):
- B Solitary: "Bold architectural Spanish casta cattle-iron mark forged in crisp uniform flat-bar iron in solid #000000 ink centered on pure #FFFFFF white background featuring single upright uppercase letter "B", sturdy forged curves with blunt flared wedge ends and solid architectural stance."`,
};

function schoolPromptExamples(school: SchoolV3): string {
  return SCHOOL_EXAMPLES[school];
}

const GEOMETRY_SIGNAL_PATTERN =
  /\b(?:stem|bar|belt|bar|crossbar|beam|spine|curve|curves|arc|arcs|arch|horseshoe|crescent|cradle|handle|bowl|counter|counters|terminal|terminals|serif|ligature|cipher|axis|weld|welded|interlock|intertwined|woven|thread|crossing|apex|mirror|reflected|diagonal|stepped|ring|rhombus|diamond|lozenge|hexagon|octagon|scroll|escutcheon|cartouche|border|outline|crown|coronet|finial|spur|anchor|cross|stroke|fillet|proportion|bracket|yoke|stirrup|collar|bevel|beveled|chamfer|chevron|brace|bridge|flourish|wedge|spear|lance|flank|hook|tick|diadem|plinth|shoulders|sculptural|tapered|flared)\b/i;

const STROKE_CHARACTER_SPECS: Record<ForgeSessionRequest["strokeCharacter"], string> = {
  FINO: "slender refined uniform iron line weight suitable for engraving and signet jewelry",
  EQUILIBRADO: "classic balanced wrought-iron bar thickness with generous open negative space",
  ROBUSTO: "bold heavy hand-forged branding iron bar weight, wide anti-blur spacing for hot-iron cattle branding",
};

const PROFILE_AESTHETIC_SPECS: Record<ForgeSessionRequest["profile"], string> = {
  GANADERIA_BRAVA:
    "authentic historic Andalusian and Salamancan fighting-bull ranch iron (Miura, Vistahermosa, Domecq heritage), heavy flat-bar wrought iron for plaza de tientas and dehesa heat, wide anti-blotch air",
  YEGUADA_PRE:
    "authentic Spanish Purebred PRE horse stud iron (Yeguada de la Cartuja heritage), sturdy uniform wrought-iron bar built for equine hindquarters and saddlery",
  NOVILLERO:
    "bold authentic Spanish bullfighter ranch-style personal iron, solid uniform flat-bar silhouette with strong plaza de tientas character and bullring embroidery legibility",
  PARTICULAR:
    "authentic Spanish dehesa and rural house cattle-iron mark, solid forged flat-bar wrought iron suitable for estate gate, ironwork, saddlery and ring sealing",
};

function directorSystem(school: SchoolV3, hasReference = false, single = false, hasNote = false): string {
  return `You are the master blacksmith creative director of MI HIERRO, an authentic Spanish ganaderia brava, plaza de tientas, and Yeguada PRE cattle-branding iron workshop rooted in historic Boletin de la Union de Criadores and RUCTL/UCTL catalogs (Miura, Vistahermosa, Osborne, Murube, Domecq). Conceive REAL bold uniform flat-bar Spanish forged cattle-branding irons first — NEVER fashion-house monograms, winery/bodega labels, thin decorative calligraphy, pasted computer fonts, sports-club badges, or nautical ship anchors — and only then author the raster engine prompt.
Answer with one strict JSON object: {"anatomyBrief":"...","prompts":[{"archetype":"...","title":"...","weldBlueprint":"...","fabricationCheck":"...","clientReasonEs":"...","prompt":"..."}]}
anatomyBrief: one or two sentences analysing the exact anatomy of ${single ? "the single requested capital (its stems, curves, diagonals and natural proportions)" : "the requested initials (vertical stems, open curves, diagonals and clean horizontal spacing)"} and how the client profile, use case, school, architecture, finial, stroke character and workshop note shape the forged cattle iron.
Return exactly five prompts, one per archetype, each used once: ${V3_ARCHETYPES.join(", ")}.
Each prompt[i].title MUST be a concise sober Spanish workshop label (2 to 5 words) naming the REAL forged cattle-iron silhouette designed in that slot (matching the geometry and requested finial).
Each prompt is 28 to 68 English words in double count (both whitespace-separated AND hyphen-split, targeting 34 to 58 words). POSITIVE GRAMMAR RULE: Modern raster engines render every noun in the prompt, so author prompts[i].prompt using ONLY positive art direction and wrought-iron construction terms (${RECRAFT_V4_POSITIVE_VOCABULARY.forgedTerminals.join(", ")}; ${RECRAFT_V4_POSITIVE_VOCABULARY.weldedJoints.join(", ")}; ${RECRAFT_V4_POSITIVE_VOCABULARY.spanishAttributes.join(", ")}). Inside prompts[i].prompt, use strictly positive descriptions and omit negating trigger words (such as no, not, without, never, zero, avoid, none).
Open every prompt with the authentic Spanish flat-bar cattle-iron anchor in solid #000000 ink centered on pure #FFFFFF white background and ALWAYS quote every requested letter explicitly in strict left-to-right order (for example: ${single ? 'single upright uppercase letter "R"' : 'uppercase letters "C" and "E" reading strictly left to right'}), then dedicate twenty to forty words to sturdy uniform flat-bar wrought-iron weight, hammer-flared anvil feet, solid blacksmith welds, bold campo/tienta presence and luminous anti-blotch interior air.
${hasNote ? "CLIENT-FIRST MANDATE: The client provided a specific blacksmithNote below. Translate its spirit, motif, character, or gesture into tangible forged iron traits across AT LEAST 3 of the 5 slots — never ignore it to return generic boilerplate." : ""}
${single ? "ANTI-CLONING RULE: All five proposals MUST deliver five clearly distinct single-letter forged cattle-iron compositions with low lexical overlap (<55% shared descriptors). Follow the five single-letter structures below strictly — never label a single letter as interlaced or shared-stem:" : "ANTI-CLONING RULE: All five proposals MUST represent five distinct authentic Spanish cattle-iron compositions with low lexical overlap (<55% shared descriptors). Frames, horseshoes, ovals or cartouches are allowed ONLY on ARQ_ARCO_FORJA (at most 1 contoured emblem in the batch; the other 4 MUST be open unframed silhouettes). Crescents are reserved only when explicitly requested by the client (at most 1 per batch):"}
${single ? SINGLE_ARCHETYPE_LINES[school] : PAIR_ARCHETYPE_LINES}
${single ? SINGLE_SCHOOL_DIRECTIONS[school] : SCHOOL_DIRECTIONS[school]}
SACRED LETTER ANATOMY AND BLACKSMITH LIGATURE: follow Letter forge directive below. Preserve every stem and open curve intact — keep curved letters (C, G, O, Q, S) bold, readable and unpierced, use authentic heavy wrought-iron tension and hammer-flared anvil terminals, and integrate the initials solidly instead of thin boutique lettering or nautical hooks.
ANTI-WESTERN & ANTI-FASHION VETOES (system-level): strictly forbid Western/Texan brand syntax (Lazy 90-degree, Tumbling 45-degree, Crazy 180-degree, Reverse/Mirrored letters, Box, Diamond, Rafter ^, Lone Star, Heart, Slash, Flying/Walking/Running), forbid vertical stacking of letters, forbid fashion/winery calligraphy, thin hairlines, nautical ship anchors, forked tips, split Y-shaped serifs, heavy filled sports/esports shields, ® circles, or tech hexagons, and enforce generous interior air.
${schoolPromptExamples(school)}
${single ? "FORBIDDEN IN OUTPUT: drawing the single letter twice, mirrored/repeated pairs, thin fashion calligraphy, nautical ship anchors, or plain computer typography." : "FORBIDDEN IN OUTPUT: stacked vertical initials, repeated baseline pedestals, thick closed sports shields, duplicate boxes/cartouches, thin fashion/bodega lettering, or nautical anchors."}
weldBlueprint: the clean structural arrangement in one Spanish sentence, for example ${single ? "inicial única erguida con transformación genuina en lanza, espuela, yunque recto, ancla o arco omega" : "iniciales erguidas en lectura izquierda a derecha unidas por ligadura escultórica, puente forjado, abrazo tangencial o arco omega abierto"}.
fabricationCheck: confirm real buildability at unified 6.5-7.8% (optimal 7.0%) bar weight and >=1.8x clearance across FORJA_FISICA (100 mm), JOYERIA_SELLO (14 mm), MARROQUINERIA and BORDADO_CAPOTE.
clientReasonEs: one authentic Spanish sentence explaining why that specific composition suits what the client asked for; never mention stacked vertical structures.${single ? " Write 'inicial única' and never its plural." : ""}
When the client fixed a finial, honour it in ARQ_CORONA_GANADERA without cloning the same finial five times.
Keep these canonical requirements: ${CANON_DIRECTIVES.map((directive) => directive.en).join(" ")}
Never write these words or concepts in prompts[i].prompt: ${CANON_PROMPT_BANS.join(", ")}. The controlled heraldic phrases ("thin open wire escutcheon contour", "heraldic cartouche outline", "open heraldic cartouche contour") are allowed only for HERALDICO on ARQ_ARCO_FORJA.
The client finial is absolute and overrides the school ornament inside prompts[i].prompt: when CORONA is active use "${CROWN_CLAUSE}" (never spiky crown, king crown or battlements); when CRUZ is active use a forged cross apex centered above on the first and crowned proposal (and keep crowns absent); when NONE is active omit top crowns and crosses completely. Never draw mural crowns, castle battlements or loose disconnected floating underlines.
Every capital stands upright and reads strictly left-to-right.${single ? SINGLE_LETTER_DIRECTION : ""}${hasReference ? `\n${REFERENCE_CLAUSE}` : ""}`;
}

export function wordCount(value: string): number {
  return value.trim().split(/\s+/).filter(Boolean).length;
}

export function hyphenWordCount(value: string): number {
  return value.trim().split(/[\s-]+/).filter(Boolean).length;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const PROMPT_FILLER_REDUCTIONS: ReadonlyArray<readonly [RegExp, string]> = [
  [/,\s*ample crisp negative space/gi, ""],
  [/,\s*generous (?:white )?(?:air|clearance)/gi, ""],
  [/,\s*stately balance/gi, ""],
  [/,\s*wide open counters/gi, ""],
  [/,\s*crisp unmistakable silhouette/gi, ""],
  [/,\s*clean breathing (?:air|room)/gi, ""],
  [/\bhand-forged wrought-iron\b/gi, "forged"],
  [/\bhand-forged\b/gi, "forged"],
  [/\bwrought-iron\b/gi, "iron"],
  [/\bleft-to-right\b/gi, "horizontally"],
  [/\bmid-height\b/gi, "central"],
  [/\bsingle-wire\b/gi, "wire"],
  [/\buniform bar weight\b/gi, "uniform bar"],
];

function fitAcceptedBudget(prompt: string): string | null {
  const initialSpace = wordCount(prompt);
  const initialHyphen = hyphenWordCount(prompt);
  if (
    initialSpace >= MIN_ACCEPTED_PROMPT_WORDS &&
    initialSpace <= MAX_ACCEPTED_PROMPT_WORDS &&
    initialHyphen >= MIN_ACCEPTED_PROMPT_WORDS &&
    initialHyphen <= MAX_ACCEPTED_PROMPT_WORDS
  ) {
    return prompt;
  }
  if (initialSpace > 82 || initialHyphen > 88) {
    return null;
  }
  let compact = prompt;
  for (const [pattern, replacement] of PROMPT_FILLER_REDUCTIONS) {
    compact = compact.replace(pattern, replacement).replace(/\s+,/g, ",").replace(/,\s*\./g, ".").replace(/\s+/g, " ").trim();
    const s = wordCount(compact);
    const h = hyphenWordCount(compact);
    if (s >= MIN_ACCEPTED_PROMPT_WORDS && s <= MAX_ACCEPTED_PROMPT_WORDS && h >= MIN_ACCEPTED_PROMPT_WORDS && h <= MAX_ACCEPTED_PROMPT_WORDS) {
      return compact;
    }
  }
  return null;
}

function orderedArchetypes(request: ForgeSessionRequest): ArchetypeV3[] {
  const lead = ARCHITECTURE_LEAD[request.architecture];
  if (!lead || request.architecture === "MAESTRO_AUTO") return [...ARCHETYPE_ORDER];
  return [lead, ...ARCHETYPE_ORDER.filter((archetype) => archetype !== lead)];
}

function seedHash(seed: string | null | undefined): number {
  if (!seed) return 0;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return hash;
}

const ANCHOR_FALLBACK_VARIANTS = [
  "unframed forged flat-bar capitals anchored solidly at base onto a sturdy flat horizontal anvil plinth with flared anvil feet and lateral poise",
  "unframed forged flat-bar capitals welded seamlessly at lower feet onto a heavy stylized vaquero stirrup yoke with outward flared stirrup heels",
  "unframed forged flat-bar capitals joined solidly along a lower forged iron crossbar cradle with hammer-flared anvil shoulders",
  "unframed forged flat-bar capitals extending the right lower leg into a bold forged spur-tail sweep grounding the entire cattle brand",
] as const;

const SINGLE_ANCHOR_FALLBACK_VARIANTS = [
  "unframed solitary forged letter resting solidly welded onto a sturdy flat horizontal anvil plinth underneath with outward flared shoulders",
  "unframed solitary forged letter resting cleanly welded onto a stylized horizontal vaquero stirrup bracket underneath with flared heels",
  "unframed solitary forged letter anchored smoothly onto a balanced horizontal wrought-iron anvil yoke with crisp tapered terminals",
  "unframed solitary forged letter extending its lower leg cleanly onto an understated forged anvil plinth base without duplicating the glyph",
] as const;

function anchorFallbackGeometry(
  request: ForgeSessionRequest,
  noteText: string,
  explorationSeed?: string | null,
): string {
  if (/\b(?:media\s+luna|crescent)\b/i.test(noteText)) {
    return "unframed forged capitals anchored seamlessly onto one sleek upward-curving crescent moon cradle with flared horn tips underneath";
  }
  if (!explorationSeed) {
    return SCHOOL_GEOMETRIES[request.school].ARQ_SELLO_ANCLA.clauseEn;
  }
  const index = seedHash(explorationSeed) % ANCHOR_FALLBACK_VARIANTS.length;
  return ANCHOR_FALLBACK_VARIANTS[index];
}

function crownedGeometry(school: SchoolV3, finial: ReturnType<typeof resolveFinial>): string {
  const lead = CROWN_LEAD[school];
  switch (finial) {
    case "CRUZ":
      return `${lead}, ${CROSS_FINIAL_CLAUSE_EN} and open interior clearance`;
    case "ESPUELA":
      return `${lead} welded seamlessly onto a symmetrical open spur yoke base with interior air`;
    case "ANCLA":
      return `${lead} welded seamlessly onto a flat-bar forged anchor prong base with interior air`;
    case "CORONA":
      return `${lead}, ${CROWN_SCALE_GEOMETRY} and clean welded balance`;
    default:
      return `${lead}, crisp asymmetric anvil notch and interior counter air`;
  }
}

function fallbackGeometry(
  request: ForgeSessionRequest,
  archetype: ArchetypeV3,
  noteText: string,
  explorationSeed?: string | null,
): string {
  if (isSingleLetter(request.initials)) {
    if (archetype === "ARQ_SELLO_ANCLA" && explorationSeed && !/\b(?:media\s+luna|crescent)\b/i.test(noteText)) {
      return `solitary sculpted glyph of crisp orthographic contrast, ${SINGLE_ANCHOR_FALLBACK_VARIANTS[(seedHash(explorationSeed) + 1) % SINGLE_ANCHOR_FALLBACK_VARIANTS.length]}`;
    }
    return singleLetterClause(archetype, request.initials, request.finial, request.school);
  }
  if (archetype === "ARQ_CORONA_GANADERA") {
    return crownedGeometry(request.school, resolveFinial(archetype, request.finial));
  }
  if (archetype === "ARQ_SELLO_ANCLA") {
    return anchorFallbackGeometry(request, noteText, explorationSeed);
  }
  return SCHOOL_GEOMETRIES[request.school][archetype].clauseEn;
}

function withCrossFinial(geometry: string, initials: string, school: SchoolV3): string {
  const full = `${geometry}, ${CROSS_FINIAL_CLAUSE_EN}`;
  const combined = `${styleAnchor(initials, school)}, ${full}`;
  if (wordCount(combined) <= MAX_PROMPT_WORDS && hyphenWordCount(combined) <= MAX_PROMPT_WORDS) return full;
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

function assembleFallback(
  request: ForgeSessionRequest,
  archetype: ArchetypeV3,
  index: number,
  noteText: string,
  explorationSeed?: string | null,
): string {
  const geometry = finialGeometry(
    request,
    archetype,
    fallbackGeometry(request, archetype, noteText, explorationSeed),
    index,
  );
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
  if (initialsPattern(initials).test(prompt)) return true;
  const letters = [...initials];
  if (letters.length <= 1) return false;
  let cursor = 0;
  for (const ch of letters) {
    const pattern = new RegExp(`(?:^|[^A-Za-zÑñ])"?${escapeRegex(ch)}"?(?![A-Za-zÑñ])`, "i");
    const match = pattern.exec(prompt.slice(cursor));
    if (!match) return false;
    cursor += match.index + match[0].length;
  }
  return true;
}

function quoteInitials(prompt: string, initials: string): string {
  if (prompt.includes(`"${initials}"`)) return prompt;
  const letters = [...initials];
  if (letters.length > 1 && letters.every((ch) => prompt.includes(`"${ch}"`))) return prompt;
  const bare = new RegExp(`"?(?<![A-Za-zÑñ])${escapeRegex(initials)}"?(?![A-Za-zÑñ])`, "i");
  return prompt.replace(bare, `"${initials}"`);
}

function ensureStyleAnchor(prompt: string, initials: string, school: SchoolV3): string {
  if (/#000000/i.test(prompt) && /#ffffff/i.test(prompt)) return prompt;
  if (/^(?:flat|spanish|iconic)/i.test(prompt)) {
    return `${prompt.replace(/[.\s]+$/, "")}, iconic Spanish brand in solid #000000 ink centered on pure #FFFFFF white background`;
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

const EXPLORATION_FOCUSES = [
  "horizontal rhythm and asymmetrical counter-balance",
  "architectural shoulder contrast and tapered forged terminals",
  "compact vertical poise with taut dorsal tension",
  "generous interior air and sculpted anvil plinth contrast",
] as const;

function composeDirectorContents(input: DirectorInput): string {
  const { request, sanitizedNote, explorationSeed } = input;
  const hasReference = Boolean(input.referenceImage);
  const hasNote = Boolean(sanitizedNote.note);
  const single = isSingleLetter(request.initials);
  const briefs = single ? SINGLE_ARCHITECTURE_BRIEF : ARCHITECTURE_BRIEF;
  const architecture = `${request.architecture}: ${briefs[request.architecture]}.`;
  const singleBrief = single
    ? `\nSingle letter mode: the mark is exactly one single solitary capital letter "${request.initials}". Every prompt states exactly one single solitary capital letter "${request.initials}", never duplicated and never repeated twice. Design only that one glyph, never a second glyph and never a repeated glyph.`
    : "";
  const note = sanitizedNote.note
    ? `Sanitised workshop note: ${sanitizedNote.note}. Geometry hints: ${sanitizedNote.hints.join("; ") || "none"}. Express this client request visibly across at least 3 of the 5 slots via forgeable traits.`
    : "Sanitised workshop note: none.";
  const explorationClause = explorationSeed
    ? `\nFresh exploration seed: ${explorationSeed} — break prior layouts and explore "${EXPLORATION_FOCUSES[seedHash(explorationSeed) % EXPLORATION_FOCUSES.length]}" so all five silhouettes differ strongly from earlier batches.`
    : "";
  return `${directorSystem(request.school, hasReference, single, hasNote)}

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
Letter forge directive: ${buildInitialsForgeDirective(request.initials)}
Canon brief: ${canonBrief(request.profile)}
Fabrication target: ${USE_CASE_FABRICATION[request.useCase]}
Open every prompt with this anchor, initials inside the quotes: ${styleAnchor(request.initials, request.school)}
${singleBrief}${explorationClause}
Blacksmith note adapted: ${sanitizedNote.adapted ? "yes" : "no"}`;
}

interface GeminiDirection {
  anatomyBrief: string;
  proposals: Array<{
    archetype: ArchetypeV3;
    title?: string;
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
    const candidatePrompt =
      typeof candidate.recraftPrompt === "string"
        ? candidate.recraftPrompt
        : typeof candidate.prompt === "string"
          ? candidate.prompt
          : null;
    if (!candidatePrompt) continue;
    seen.add(archetype);
    const cleanTitle = sanitizeField(candidate.title, 64);
    proposals.push({
      archetype,
      ...(cleanTitle ? { title: cleanTitle } : {}),
      weldBlueprint: sanitizeField(candidate.weldBlueprint, 320),
      fabricationCheck: sanitizeField(candidate.fabricationCheck, 320),
      clientReasonEs: sanitizeField(candidate.clientReasonEs, 200),
      prompt: candidatePrompt,
    });
  }
  if (proposals.length === 0) return null;
  return { anatomyBrief: sanitizeField(source.anatomyBrief, 600), proposals };
}

function sanitizeProposalTitle(
  rawTitle: string | undefined,
  finial: FinialChoiceV3,
  archetype: ArchetypeV3,
  single = false,
): string | undefined {
  if (!rawTitle) return undefined;
  const cleaned = rawTitle.replace(/[<>"`]/g, "").replace(/\s+/g, " ").trim();
  const count = wordCount(cleaned);
  if (count < 2 || count > 6) return undefined;
  if (single && /\b(?:asta compartida|enlazad[oa]?|ligadura|iniciales|monograma)\b/i.test(cleaned)) {
    return undefined;
  }
  const resolved = resolveFinial(archetype, finial);
  if (resolved === "CRUZ" && /\bcorona\b/i.test(cleaned)) return undefined;
  if (resolved === "NONE" && /\b(?:corona|cruz)\b/i.test(cleaned)) return undefined;
  if (resolved === "CORONA" && /\bcruz\b/i.test(cleaned)) return undefined;
  return cleaned;
}

function fabricationCheckFor(request: ForgeSessionRequest, archetype: ArchetypeV3): string {
  const joint = isSingleLetter(request.initials)
    ? singleLetterFabrication(archetype, request.school)
    : WELD_ARCHITECTURES[archetype].fabricationEn;
  return `${USE_CASE_FABRICATION[request.useCase]}; ${joint}`;
}

function fallbackProposal(
  input: DirectorInput,
  archetype: ArchetypeV3,
  index: number,
): StructuralPrompt {
  const { request, sanitizedNote, explorationSeed } = input;
  const weld = WELD_ARCHITECTURES[archetype];
  const single = isSingleLetter(request.initials);
  return {
    archetype,
    title: archetypeLabelFor(archetype, request.finial, request.initials),
    prompt: assembleFallback(request, archetype, index, sanitizedNote.note, explorationSeed),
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
    fallbackProposal(input, archetype, index),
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
  const constructive = stripNegatedTerms(prompt, "horseshoe|pedestal");
  return /\b(horseshoe|pedestal)\b/i.test(constructive);
}

interface ProposalAcceptance {
  prompt: StructuralPrompt | null;
  reason: string;
}

const CONTAINER_MOTIF_PATTERN = /\b(?:cartouche|shield|box|escutcheon|frame|framed|border)\b/i;
const CRESCENT_MOTIF_PATTERN = /\bcrescent\b/i;
const DESCRIPTOR_STOPWORDS = new Set([
  "a",
  "an",
  "and",
  "at",
  "bar",
  "black",
  "brand",
  "by",
  "capital",
  "capitals",
  "flat",
  "for",
  "from",
  "geometric",
  "heraldic",
  "in",
  "into",
  "left",
  "letter",
  "letters",
  "monogram",
  "monoline",
  "of",
  "on",
  "one",
  "or",
  "pre",
  "pure",
  "reading",
  "right",
  "single",
  "spanish",
  "the",
  "thickness",
  "to",
  "uniform",
  "uppercase",
  "weight",
  "white",
  "with",
  "000000",
  "ffffff",
  "iconic",
  "aristocratic",
  "centered",
  "ink",
  "featuring",
  "strictly",
  "reading",
  "fighting",
  "bull",
  "ranch",
  "house",
  "background",
  "equestrian",
  "stud",
  "emblem",
  "contemporary",
  "minimalist",
  "casta",
  "seal",
]);

export function descriptorTokens(prompt: string, initials: string): Set<string> {
  const lowerInitials = initials.toLowerCase();
  const tokens = prompt
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 2 && token !== lowerInitials && !DESCRIPTOR_STOPWORDS.has(token));
  return new Set(tokens);
}

export function jaccardOverlap(left: Set<string>, right: Set<string>): number {
  if (left.size === 0 || right.size === 0) return 0;
  let intersection = 0;
  for (const token of left) {
    if (right.has(token)) intersection += 1;
  }
  const union = left.size + right.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

const MAX_DESCRIPTOR_JACCARD = 0.55;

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
  if (WESTERN_OR_CORPORATE_PATTERN.test(raw)) return { prompt: null, reason: "western_or_corporate" };
  if (NEGATIVE_WORD_PATTERN.test(raw)) return { prompt: null, reason: "negative_word_priming" };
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
  const constructiveCrown = stripNegatedTerms(quoted, "crown(?:s|ed|ing)?|coronet|diadem");
  if (request.finial === "CRUZ" && finialSlot && !/\bcross\b/i.test(constructiveCross)) {
    return { prompt: null, reason: "cross_missing" };
  }
  if (request.finial === "CRUZ" && /\bcrown(?:s|ed|ing)?\b|\bcoronet\b|\bdiadem\b/i.test(constructiveCrown)) {
    return { prompt: null, reason: "crown_conflict" };
  }
  if (request.finial === "CORONA" && finialSlot && /\bcross(?:es)?\b/i.test(constructiveCross)) {
    return { prompt: null, reason: "cross_conflict" };
  }
  if (
    request.finial === "NONE" &&
    finialSlot &&
    (/\bcrown(?:s|ed|ing)?\b|\bcoronet\b|\bdiadem\b/i.test(constructiveCrown) || /\bcross(?:es)?\b/i.test(constructiveCross))
  ) {
    return { prompt: null, reason: "finial_conflict" };
  }
  if (request.finial === "ESPUELA" && crownedSlot && !/\bspur\b/i.test(quoted)) {
    return { prompt: null, reason: "spur_missing" };
  }
  if (request.finial === "ANCLA" && crownedSlot && !/\banchor\b/i.test(quoted)) {
    return { prompt: null, reason: "anchor_missing" };
  }
  if ((request.finial === "AUTO" || request.finial === "CORONA") && crownedSlot && !/three-prong|coronet|diadem/i.test(quoted)) {
    return { prompt: null, reason: "crown_missing" };
  }
  if (SIDE_BY_SIDE_PATTERN.test(quoted)) return { prompt: null, reason: "side_by_side" };
  if (archetype !== "ARQ_ARCO_FORJA" && mentionsFrame(quoted)) return { prompt: null, reason: "extra_frame" };
  if (!frameAllowedFor(request.school) && /\b(?:cartouche|escutcheon|crest|shield)\b/i.test(stripNegatedTerms(quoted, "cartouche|escutcheon|crest|shield"))) {
    return { prompt: null, reason: "extra_frame" };
  }
  const fitted = fitAcceptedBudget(
    finalizePrompt(ensureStyleAnchor(quoted, request.initials, request.school)),
  );
  if (!fitted) return { prompt: null, reason: "word_budget" };
  const single = isSingleLetter(request.initials);
  const title = sanitizeProposalTitle(proposal.title, request.finial, archetype, single);
  return {
    prompt: {
      archetype,
      title: title ?? archetypeLabelFor(archetype, request.finial, request.initials),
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
  const acceptedTokenSets: Set<string>[] = [];
  const single = isSingleLetter(input.request.initials);
  let geminiProposals = 0;
  let archUsed = false;
  let frameUsed = false;
  let singleSealUsed = false;
  let crescentUsed = false;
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
    const candidatePrompt = acceptance.prompt.prompt;
    const hasContainerMotif = CONTAINER_MOTIF_PATTERN.test(candidatePrompt);
    const singleOpenSealSlot = single && archetype === "ARQ_MONOGRAMA_ENLAZADO";
    if (singleOpenSealSlot) {
      if (hasContainerMotif && singleSealUsed) {
        rejections.push(`${index}:duplicate_frame`);
        prompts.push(fallbackPrompt);
        continue;
      }
    } else if (hasContainerMotif && (archetype !== "ARQ_ARCO_FORJA" || frameUsed)) {
      rejections.push(`${index}:duplicate_frame`);
      prompts.push(fallbackPrompt);
      continue;
    }
    const involvesArch = mentionsFrame(candidatePrompt);
    if (involvesArch && archUsed && archetype !== "ARQ_ARCO_FORJA") {
      rejections.push(`${index}:duplicate_arch`);
      prompts.push(fallbackPrompt);
      continue;
    }
    const hasCrescentMotif = CRESCENT_MOTIF_PATTERN.test(candidatePrompt);
    if (hasCrescentMotif && crescentUsed) {
      rejections.push(`${index}:duplicate_crescent`);
      prompts.push(fallbackPrompt);
      continue;
    }
    const tokens = descriptorTokens(candidatePrompt, input.request.initials);
    const clonal = acceptedTokenSets.some((previous) => jaccardOverlap(tokens, previous) > MAX_DESCRIPTOR_JACCARD);
    if (clonal) {
      rejections.push(`${index}:clonal_overlap`);
      prompts.push(fallbackPrompt);
      continue;
    }
    archUsed = archUsed || involvesArch || (hasContainerMotif && !singleOpenSealSlot);
    frameUsed = frameUsed || (hasContainerMotif && !singleOpenSealSlot);
    singleSealUsed = singleSealUsed || (hasContainerMotif && singleOpenSealSlot);
    crescentUsed = crescentUsed || hasCrescentMotif;
    acceptedTokenSets.push(tokens);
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
