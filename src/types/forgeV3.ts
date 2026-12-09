import { z } from "zod";

export const V3_PROFILES = ["GANADERIA_BRAVA", "YEGUADA_PRE", "NOVILLERO", "PARTICULAR"] as const;
export const V3_USE_CASES = ["FORJA_FISICA", "JOYERIA_SELLO", "MARROQUINERIA", "BORDADO_CAPOTE", "DIGITAL"] as const;
export const V3_SCHOOLS = ["TRADICIONAL", "MONOGRAMA", "HERALDICO", "GEOMETRICO"] as const;
export const V3_ARCHITECTURES = [
  "MAESTRO_AUTO",
  "INICIAL_PROTAGONISTA",
  "LIGADURA_ENLAZADA",
  "HERRADURA_ARO",
  "SELLO_UN_TRAZO",
] as const;
export const V3_FINIALS = ["NONE", "CORONA", "CRUZ", "ESPUELA", "ANCLA"] as const;
export const V3_FINIAL_CHOICES = ["AUTO", ...V3_FINIALS] as const;
export const V3_STROKE_CHARACTERS = ["FINO", "EQUILIBRADO", "ROBUSTO"] as const;

export const V3_STRUCTURES = [
  "ASTA_COMPARTIDA",
  "MONOGRAMA_ENLAZADO",
  "CORONA_GANADERA",
  "ARCO_FORJA",
  "SELLO_ANCLA",
] as const;

export const V3_ARCHETYPES = [
  "ARQ_ASTA_COMPARTIDA",
  "ARQ_MONOGRAMA_ENLAZADO",
  "ARQ_CORONA_GANADERA",
  "ARQ_ARCO_FORJA",
  "ARQ_SELLO_ANCLA",
] as const;

export const V3_EVENT_TYPES = [
  "compiling",
  "forging",
  "auditing",
  "retrying",
  "watermarking",
  "completed",
  "failed",
] as const;

export const V3_REFINEMENTS = ["THICKER", "THINNER", "CLEANER", "ADD_CROWN", "ADD_CROSS", "REMOVE_FINIAL", "VARIATE"] as const;

export const V3_JOB_STATUSES = [
  "QUEUED",
  "COMPILING",
  "FORGING",
  "AUDITING",
  "RETRYING",
  "WATERMARKING",
  "COMPLETED",
  "FAILED",
] as const;

export type ProfileV3 = (typeof V3_PROFILES)[number];
export type UseCaseV3 = (typeof V3_USE_CASES)[number];
export type SchoolV3 = (typeof V3_SCHOOLS)[number];
export type ArchitectureV3 = (typeof V3_ARCHITECTURES)[number];
export type FinialV3 = (typeof V3_FINIALS)[number];
export type FinialChoiceV3 = (typeof V3_FINIAL_CHOICES)[number];
export type StrokeCharacterV3 = (typeof V3_STROKE_CHARACTERS)[number];
export type StructureV3 = (typeof V3_STRUCTURES)[number];
export type ArchetypeV3 = (typeof V3_ARCHETYPES)[number];
export type EventTypeV3 = (typeof V3_EVENT_TYPES)[number];
export type RefinementV3 = (typeof V3_REFINEMENTS)[number];
export type JobStatusV3 = (typeof V3_JOB_STATUSES)[number];

export const V3_PROFILE_META: Record<ProfileV3, { label: string; emphasis: string }> = {
  GANADERIA_BRAVA: {
    label: "Ganadería brava",
    emphasis: "Peso, simetría heráldica y lectura a distancia sobre cancela.",
  },
  YEGUADA_PRE: {
    label: "Yeguada PRE",
    emphasis: "Nobleza ecuestre para marroquinería, cuero y cancela.",
  },
  NOVILLERO: {
    label: "Novillero",
    emphasis: "Marca personal compacta, legible en capote de brega y polo.",
  },
  PARTICULAR: {
    label: "Casa o Finca",
    emphasis: "Monograma familiar para casa, cancela, sello y papelería.",
  },
};

export const V3_USE_CASE_META: Record<UseCaseV3, { label: string; clearanceMultiplier: number }> = {
  FORJA_FISICA: { label: "Forja física", clearanceMultiplier: 1.5 },
  JOYERIA_SELLO: { label: "Joyería y sello", clearanceMultiplier: 1.25 },
  MARROQUINERIA: { label: "Marroquinería", clearanceMultiplier: 1.4 },
  BORDADO_CAPOTE: { label: "Bordado capote o polo", clearanceMultiplier: 1.35 },
  DIGITAL: { label: "Digital", clearanceMultiplier: 1.2 },
};

export const V3_SCHOOL_META: Record<SchoolV3, { label: string; styleEnv: string }> = {
  TRADICIONAL: { label: "Tradicional", styleEnv: "RECRAFT_STYLE_V4_TRADICIONAL" },
  MONOGRAMA: { label: "Monograma", styleEnv: "RECRAFT_STYLE_V4_MONOGRAMA" },
  HERALDICO: { label: "Heráldico", styleEnv: "RECRAFT_STYLE_V4_HERALDICO" },
  GEOMETRICO: { label: "Geométrico", styleEnv: "RECRAFT_STYLE_V4_GEOMETRICO" },
};

export const V3_ARCHETYPE_META: Record<ArchetypeV3, { label: string; structure: StructureV3; finial: FinialV3 }> = {
  ARQ_ASTA_COMPARTIDA: { label: "Monograma de asta compartida", structure: "ASTA_COMPARTIDA", finial: "NONE" },
  ARQ_MONOGRAMA_ENLAZADO: { label: "Monograma enlazado clásico", structure: "MONOGRAMA_ENLAZADO", finial: "NONE" },
  ARQ_CORONA_GANADERA: { label: "Hierro coronado tradicional", structure: "CORONA_GANADERA", finial: "CORONA" },
  ARQ_ARCO_FORJA: { label: "Hierro con arco de forja", structure: "ARCO_FORJA", finial: "NONE" },
  ARQ_SELLO_ANCLA: { label: "Hierro con base de ancla", structure: "SELLO_ANCLA", finial: "NONE" },
};

export const V3_REFINEMENT_META: Record<RefinementV3, { label: string; endpoint: "imageToImage" | "inpaint" | "variate" }> = {
  THICKER: { label: "Más grosor", endpoint: "imageToImage" },
  THINNER: { label: "Menos grosor", endpoint: "imageToImage" },
  CLEANER: { label: "Más limpio", endpoint: "imageToImage" },
  ADD_CROWN: { label: "Añadir corona", endpoint: "inpaint" },
  ADD_CROSS: { label: "Añadir cruz", endpoint: "inpaint" },
  REMOVE_FINIAL: { label: "Quitar remate", endpoint: "inpaint" },
  VARIATE: { label: "Otra variante", endpoint: "variate" },
};

const initialsSchema = z
  .string()
  .trim()
  .transform((value) => value.toUpperCase())
  .pipe(z.string().regex(/^[A-ZÑ]{1,3}$/, "Usa de 1 a 3 iniciales en mayúsculas"));

export const blacksmithNoteSchema = z
  .string()
  .trim()
  .max(140, "La indicación no puede superar 140 caracteres")
  .default("");

export const forgeSessionRequestSchema = z
  .object({
    initials: initialsSchema,
    profile: z.enum(V3_PROFILES),
    useCase: z.enum(V3_USE_CASES),
    school: z.enum(V3_SCHOOLS),
    architecture: z.enum(V3_ARCHITECTURES).default("MAESTRO_AUTO"),
    finial: z.enum(V3_FINIAL_CHOICES).default("AUTO"),
    strokeCharacter: z.enum(V3_STROKE_CHARACTERS).default("EQUILIBRADO"),
    blacksmithNote: blacksmithNoteSchema,
    fresh: z.boolean().optional(),
  })
  .strict();

export type ForgeSessionRequest = z.infer<typeof forgeSessionRequestSchema>;

export const forgeJobContextSchema = z
  .object({
    jobId: z.string().min(1).max(64),
    initials: z.string().regex(/^[A-ZÑ]{1,3}$/),
    profile: z.enum(V3_PROFILES),
    useCase: z.enum(V3_USE_CASES),
    school: z.enum(V3_SCHOOLS),
    architecture: z.enum(V3_ARCHITECTURES),
    finial: z.enum(V3_FINIAL_CHOICES),
    strokeCharacter: z.enum(V3_STROKE_CHARACTERS),
  })
  .strict();

export type ForgeJobContextV3 = z.infer<typeof forgeJobContextSchema>;

export const forgeScoresSchema = z.object({
  legibility: z.number().int().min(0).max(100),
  balance: z.number().int().min(0).max(100),
  forgeability: z.number().int().min(0).max(100),
});

export const forgeProposalSchema = z
  .object({
    renderId: z.string().min(1),
    slot: z.number().int().min(0).max(4),
    archetype: z.enum(V3_ARCHETYPES),
    archetypeLabel: z.string().min(2).max(60),
    previewUrl: z.string().startsWith("/api/forge/preview/"),
    scores: forgeScoresSchema,
    forgeabilityIndex: z.number().int().min(0).max(100),
    clientReasonEs: z.string().min(2).max(200).optional(),
  })
  .strict();

export type ForgeProposalV3 = z.infer<typeof forgeProposalSchema>;

const eventBase = {
  jobId: z.string().min(1),
  at: z.number().int().nonnegative(),
};

export const forgeEventSchema = z.discriminatedUnion("type", [
  z.object({
    ...eventBase,
    type: z.literal("compiling"),
    progress: z.number().int().min(0).max(100),
    message: z.string().min(1),
  }),
  z.object({
    ...eventBase,
    type: z.literal("forging"),
    delivered: z.number().int().min(0).max(5),
    total: z.literal(5),
    slot: z.number().int().min(0).max(4),
  }),
  z.object({
    ...eventBase,
    type: z.literal("auditing"),
    passed: z.number().int().min(0).max(5),
    total: z.literal(5),
  }),
  z.object({
    ...eventBase,
    type: z.literal("retrying"),
    slot: z.number().int().min(0).max(4),
    attempt: z.literal(1),
  }),
  z.object({
    ...eventBase,
    type: z.literal("watermarking"),
    ready: z.number().int().min(0).max(5),
    total: z.literal(5),
  }),
  z.object({
    ...eventBase,
    type: z.literal("completed"),
    proposals: z.array(forgeProposalSchema).min(1).max(5),
    adaptedNote: z.boolean(),
    cached: z.boolean(),
  }),
  z.object({
    ...eventBase,
    type: z.literal("failed"),
    code: z.enum(["RECRAFT_UNAVAILABLE", "QUALITY_REJECTED", "RATE_LIMITED", "KILL_SWITCH", "INVALID_INPUT"]),
    message: z.string().min(1),
  }),
]);

export type ForgeEventV3 = z.infer<typeof forgeEventSchema>;

export const forgeJobSnapshotSchema = z
  .object({
    jobId: z.string().min(1),
    status: z.enum(V3_JOB_STATUSES),
    events: z.array(forgeEventSchema),
    proposals: z.array(forgeProposalSchema).max(5),
    adaptedNote: z.boolean(),
    createdAt: z.number().int().nonnegative(),
    updatedAt: z.number().int().nonnegative(),
  })
  .strict();

export type ForgeJobSnapshot = z.infer<typeof forgeJobSnapshotSchema>;

export const refinementRequestSchema = z
  .object({
    jobId: z.string().min(1).max(64),
    renderId: z.string().min(1).max(64),
    action: z.enum(V3_REFINEMENTS),
  })
  .strict();

export type RefinementRequestV3 = z.infer<typeof refinementRequestSchema>;

export const qualityPhaseASchema = z.object({
  passed: z.boolean(),
  inkCoverage: z.number().min(0).max(1),
  connectedComponents: z.number().int().min(0),
  marginBlackPixels: z.number().int().min(0),
  minStrokeRatio: z.number().min(0),
  maxStrokeVariance: z.number().min(0),
  reasons: z.array(z.string().min(1)),
});

export type QualityPhaseA = z.infer<typeof qualityPhaseASchema>;

export const qualityPhaseBSchema = z.object({
  passed: z.boolean(),
  initialsMatch: z.boolean(),
  leftToRight: z.boolean(),
  animalFree: z.boolean(),
  threeDFree: z.boolean(),
  extraTextFree: z.boolean(),
  finialMatches: z.boolean(),
  forgeWelded: z.boolean().optional(),
  logoFree: z.boolean().optional(),
  crownCanonical: z.boolean().optional(),
  reasons: z.array(z.string().min(1)),
});

export type QualityPhaseB = z.infer<typeof qualityPhaseBSchema>;

export const qualityGateResultSchema = z.object({
  phaseA: qualityPhaseASchema,
  phaseB: qualityPhaseBSchema.nullable(),
  forgeabilityIndex: z.number().int().min(0).max(100),
  passed: z.boolean(),
});

export type QualityGateResultV3 = z.infer<typeof qualityGateResultSchema>;
