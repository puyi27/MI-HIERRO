import { z } from "zod";
import { STYLE_TYPES, TERMINAL_STYLES } from "@/types/forge";

export const CANON_VIEWBOX = 300;
export const CANON_MIN_STROKE = 6;
export const CANON_MAX_STROKE = 16;
export const CANON_MIN_WELD_OVERLAP = 2;
export const CANON_MIN_BREATHING_GAP = 2;

export const CANON_LETTER_FAMILIES = [
  "straight",
  "bowl",
  "apex",
  "crossed",
  "curved",
  "angular",
] as const;

export const CANON_STROKE_AXES = ["vertical", "diagonal", "horizontal", "curve"] as const;

export const CANON_COUNTER_KINDS = ["open", "closed", "none"] as const;

export const CANON_JOINT_KINDS = ["weld", "overlap", "bridge", "knockout"] as const;

export const CANON_FORBIDDEN_MOTIFS = [
  "bull_head",
  "western_lettering",
  "jewelled_crown",
  "floating_pieces",
  "gradients",
  "personal_data",
  "photographic_texture",
] as const;

export const CANON_RULES = {
  viewBox: CANON_VIEWBOX,
  minStrokeUnits: CANON_MIN_STROKE,
  maxStrokeUnits: CANON_MAX_STROKE,
  minWeldOverlapUnits: CANON_MIN_WELD_OVERLAP,
  minBreathingGapUnits: CANON_MIN_BREATHING_GAP,
  readingDirection: "left-to-right",
  mirroring: "forbidden",
  pieces: "single_piece",
  strip: "uniform_monoline",
  palette: ["#000000", "#FFFFFF"],
} as const;

export const canonStrokeSchema = z.object({
  axis: z.enum(CANON_STROKE_AXES),
  count: z.number().int().min(1).max(4),
  weight: z.enum(["primary", "secondary"]),
});

export const canonCounterSchema = z.object({
  kind: z.enum(CANON_COUNTER_KINDS),
  count: z.number().int().min(0).max(3),
  keepsOpen: z.boolean(),
});

export const canonJointSchema = z.object({
  kind: z.enum(CANON_JOINT_KINDS),
  minOverlapUnits: z.number().min(0).max(CANON_MAX_STROKE),
});

export const canonLetterProfileSchema = z.object({
  letter: z.string().regex(/^[A-ZÑ]$/),
  family: z.enum(CANON_LETTER_FAMILIES),
  strokes: z.array(canonStrokeSchema).min(1),
  counters: z.array(canonCounterSchema),
  joints: z.array(canonJointSchema).min(1),
  reading: z.literal("latin_ltr"),
  mirroring: z.literal("forbidden"),
  minStrokeUnits: z.number().min(CANON_MIN_STROKE).max(CANON_MAX_STROKE),
  terminalStyles: z.array(z.enum(TERMINAL_STYLES)).min(1),
});

export const canonRulesSchema = z.object({
  viewBox: z.literal(CANON_VIEWBOX),
  minStrokeUnits: z.literal(CANON_MIN_STROKE),
  maxStrokeUnits: z.literal(CANON_MAX_STROKE),
  minWeldOverlapUnits: z.literal(CANON_MIN_WELD_OVERLAP),
  minBreathingGapUnits: z.literal(CANON_MIN_BREATHING_GAP),
  readingDirection: z.literal("left-to-right"),
  mirroring: z.literal("forbidden"),
  pieces: z.literal("single_piece"),
  strip: z.literal("uniform_monoline"),
  palette: z.tuple([z.literal("#000000"), z.literal("#FFFFFF")]),
});

export const taurineCanonSchema = z
  .object({
    version: z.literal("v3"),
    rules: canonRulesSchema,
    letters: z.array(canonLetterProfileSchema).min(1),
  })
  .refine((canon) => new Set(canon.letters.map((profile) => profile.letter)).size === canon.letters.length, {
    message: "El canon no admite letras duplicadas",
    path: ["letters"],
  });

export const canonPromptDescriptorSchema = z.object({
  initials: z.string().regex(/^[A-ZÑ]{1,3}$/),
  style: z.enum(STYLE_TYPES),
  readingDirection: z.literal("left-to-right"),
  mirroring: z.literal("forbidden"),
  geometry: z.array(z.string().regex(/^[a-z][a-z0-9_]{2,40}$/)).min(1).max(8),
  terminalStyle: z.enum(TERMINAL_STYLES),
  strip: z.literal("uniform_monoline"),
  pieces: z.literal("single_piece"),
  palette: z.tuple([z.literal("#000000"), z.literal("#FFFFFF")]),
  forbidden: z.array(z.enum(CANON_FORBIDDEN_MOTIFS)).min(1),
});

export type CanonLetterFamily = (typeof CANON_LETTER_FAMILIES)[number];
export type CanonStrokeAxis = (typeof CANON_STROKE_AXES)[number];
export type CanonCounterKind = (typeof CANON_COUNTER_KINDS)[number];
export type CanonJointKind = (typeof CANON_JOINT_KINDS)[number];
export type CanonForbiddenMotif = (typeof CANON_FORBIDDEN_MOTIFS)[number];
export type CanonStroke = z.infer<typeof canonStrokeSchema>;
export type CanonCounter = z.infer<typeof canonCounterSchema>;
export type CanonJoint = z.infer<typeof canonJointSchema>;
export type CanonLetterProfile = z.infer<typeof canonLetterProfileSchema>;
export type CanonRules = z.infer<typeof canonRulesSchema>;
export type TaurineCanon = z.infer<typeof taurineCanonSchema>;
export type CanonPromptDescriptor = z.infer<typeof canonPromptDescriptorSchema>;
