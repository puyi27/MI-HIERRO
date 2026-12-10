import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { buildTransparentMask } from "@/lib/ai/recraft";
import { directStructures, geminiApiKey, type DirectorReferenceImage } from "@/lib/ai/geminiDirector";
import { auditRasterBatchPhaseB, auditRasterPhaseA } from "@/lib/ai/qualityGate";
import {
  archetypeLabelFor,
  isSingleLetter,
  proposalReasonFor,
  resolveFinial,
  singleLetterClause,
  styleAnchor,
} from "@/lib/ai/taurineCanon";
import {
  forgeImageProvider,
  GEMINI_IMAGE_MODEL,
  generateRecraftV4Batch,
  RECRAFT_V4_MODEL,
  RecraftV4Error,
  recraftV4StyleId,
} from "@/lib/ai/recraftV4Client";
import { sanitizeBlacksmithNote } from "@/lib/ai/sanitizeBlacksmithNote";
import {
  estimateSessionCostEur,
  isForgeKillSwitchActive,
  recordAiTelemetry,
  recordForgeJob,
  type ForgeRenderPersistInput,
} from "@/lib/forge/forgePersistence";
import { putJobContext, putRender, saveJob } from "@/lib/forge/jobStore";
import {
  SEMANTIC_CACHE_VERSION,
  readSemanticCache,
  semanticCacheKey,
  writeSemanticCache,
  type SemanticCacheEntry,
} from "@/lib/forge/semanticCache";
import { isAdminRequest } from "@/lib/security/admin";
import { deviceKey, rateLimit, releaseRateLimit, type RateLimitResult } from "@/lib/security/rate-limit";
import { applyVerifiedSessionCookie, resolveSessionForForge } from "@/lib/security/userAuth";
import { canPersistMaster, saveMasterPng } from "@/lib/storage/masterStore";
import {
  forgeEventSchema,
  forgeSessionRequestSchema,
  V3_ARCHETYPE_META,
  type FinialChoiceV3,
  type ForgeEventV3,
  type ForgeJobSnapshot,
  type ForgeProposalV3,
  type ForgeSessionRequest,
  type JobStatusV3,
  type SchoolV3,
} from "@/types/forgeV3";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const NO_STORE = { "Cache-Control": "no-store, max-age=0" } as const;
const FORGE_SESSION_LIMIT = 1;
const FORGE_SESSION_WINDOW_SECONDS = 86400;
const RETRY_TIME_BUDGET_MS = 120_000;
const SSE_KEEPALIVE_MS = 5_000;

function forgeSessionDailyLimit(): number {
  const configured = Number(process.env.FORGE_SESSION_DAILY_LIMIT);
  if (Number.isInteger(configured) && configured >= 1) return configured;
  return FORGE_SESSION_LIMIT;
}

const REFERENCE_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const REFERENCE_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
const REFERENCE_IMAGE_MIME_ERROR = "Formato de referencia no admitido: adjunta una imagen JPEG, PNG o WebP.";
const REFERENCE_IMAGE_DECODE_ERROR = "La referencia no se ha podido decodificar. Vuelve a adjuntarla.";
const REFERENCE_IMAGE_MAGIC_ERROR = "El contenido de la referencia no coincide con el formato declarado.";
const REFERENCE_IMAGE_SIZE_ERROR = "La referencia supera los 2 MB. Adjunta una imagen más ligera.";

const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;
const BASE64_MAX_LENGTH = Math.ceil((REFERENCE_IMAGE_MAX_BYTES * 4) / 3) + 4;
const BORDERLINE_GATE_FLAGS: readonly string[] = [
  "finial_contradiction",
  "broken_frame",
  "ornament_disconnected_or_off_canon",
  "unforgeable_micro_geometry",
];
const SEVERE_GATE_FLAGS: readonly string[] = [
  "wrong_or_missing_letter",
  "amputated_or_stacked_letter",
  "pierced_curve",
  "animal",
  "not_flat",
  "logo",
  "illegible",
  "mural_crown",
  "duplicate_letter",
];

const referenceImageSchema = z
  .object({
    mimeType: z.enum(REFERENCE_IMAGE_MIME_TYPES),
    dataBase64: z.string().min(1),
  })
  .strict();

type ReferenceMime = (typeof REFERENCE_IMAGE_MIME_TYPES)[number];

function sniffReferenceMime(buffer: Buffer): ReferenceMime | null {
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

function parseReferenceImage(value: unknown): { image: DirectorReferenceImage | null; error: string | null } {
  const parsed = referenceImageSchema.safeParse(value);
  if (!parsed.success) return { image: null, error: REFERENCE_IMAGE_MIME_ERROR };
  const data = parsed.data.dataBase64.trim();
  if (data.length === 0 || data.length % 4 !== 0 || !BASE64_PATTERN.test(data)) {
    return { image: null, error: REFERENCE_IMAGE_DECODE_ERROR };
  }
  if (data.length > BASE64_MAX_LENGTH) return { image: null, error: REFERENCE_IMAGE_SIZE_ERROR };
  const buffer = Buffer.from(data, "base64");
  if (buffer.length === 0) return { image: null, error: REFERENCE_IMAGE_DECODE_ERROR };
  if (buffer.length > REFERENCE_IMAGE_MAX_BYTES) return { image: null, error: REFERENCE_IMAGE_SIZE_ERROR };
  const sniffed = sniffReferenceMime(buffer);
  if (!sniffed || sniffed !== parsed.data.mimeType) {
    return { image: null, error: REFERENCE_IMAGE_MAGIC_ERROR };
  }
  return { image: { mimeType: sniffed, dataBase64: data }, error: null };
}

function gateSeverity(failedFlags: string[], phaseAPassed: boolean): { severe: boolean; borderlineOnly: boolean } {
  const severe = failedFlags.some((flag) => SEVERE_GATE_FLAGS.includes(flag));
  const borderlineOnly =
    phaseAPassed &&
    failedFlags.length > 0 &&
    !severe &&
    failedFlags.every((flag) => BORDERLINE_GATE_FLAGS.includes(flag));
  return { severe, borderlineOnly };
}

interface SessionOutcome {
  status: "COMPLETED" | "FAILED";
  proposals: number;
  generated: number;
  retries: number;
  rejected: number;
  cached: boolean;
  costEur: number;
  renders?: ForgeRenderPersistInput[];
}

interface SlotGate {
  passed: boolean;
  index: number;
  phaseAPassed: boolean;
  criticalPass: boolean;
  score: number;
  severe: boolean;
  borderlineOnly: boolean;
  unwelded: boolean;
  rescued: boolean;
  reasons: string[];
}

function retryPromptFor(
  basePrompt: string,
  gate: SlotGate | undefined,
  school: SchoolV3,
  initials: string,
  archetype: keyof typeof V3_ARCHETYPE_META,
  finial: FinialChoiceV3,
): string {
  const summary = gate?.reasons.join(" ").toLowerCase() ?? "";
  const legibilityFailure =
    summary.includes("wrong_or_missing_letter") ||
    summary.includes("illegible") ||
    summary.includes("duplicate_letter") ||
    summary.includes("amputated_or_stacked_letter") ||
    summary.includes("pierced_curve");
  if (legibilityFailure) {
    const anchor = styleAnchor(initials, school);
    if (isSingleLetter(initials)) {
      return `${anchor}, ${singleLetterClause(archetype, initials, finial, school)}, crystal-clear upright letterform silhouette with solid uniform #000000 bar thickness on pure #FFFFFF background and ample white breathing margin.`;
    }
    const cleanPairSpec =
      archetype === "ARQ_CORONA_GANADERA" && (finial === "CRUZ" || finial === "CORONA" || finial === "AUTO")
        ? finial === "CRUZ"
          ? "crystal-clear upright capitals crowned above by a robust forged cross of matching stem thickness on pure #FFFFFF background"
          : "crystal-clear upright capitals crowned above by an open three-prong livestock crown with circular forged pearl tips on pure #FFFFFF background"
        : archetype === "ARQ_ARCO_FORJA"
          ? "crystal-clear upright capitals centered inside one clean symmetrical open omega horseshoe arch with generous white interior air"
          : "crystal-clear upright capitals joined by one clean forged belt weld, flared anvil terminals and wide open interior counters";
    return `${anchor}, ${cleanPairSpec}, solid flat #000000 ink on pure #FFFFFF background.`;
  }
  const extra: string[] = [
    "Flat pure black #000000 monoline hand-forged wrought-iron piece on pure #FFFFFF white background, uniform bar weight, wide open counters, ample crisp negative space.",
  ];
  if (gate?.unwelded || summary.includes("unwelded") || summary.includes("separate") || summary.includes("typography")) {
    extra.push(
      "Roman flared serif letters reading left to right united by a natural shared axis or welded mid-height horizontal belt bar, continuous lower forged bridge or sleek crescent curve, flared serif feet.",
    );
  }
  if (
    summary.includes("mural") ||
    summary.includes("battlement") ||
    summary.includes("crown") ||
    summary.includes("finial")
  ) {
    extra.push(
      "Centered open three-prong Spanish livestock crown with bold circular forged pearl tips cleanly separated above.",
    );
  }
  if (
    summary.includes("logo") ||
    summary.includes("shield") ||
    summary.includes("badge") ||
    school === "HERALDICO" ||
    school === "GEOMETRICO"
  ) {
    extra.push(
      school === "GEOMETRICO"
        ? "Minimalist geometric Spanish forged iron built with compass-and-ruler precision, open semicircular omega arch with flared feet, generous clean white interior."
        : school === "HERALDICO"
          ? "Crisp flat-bar open heraldic cartouche with scrolled open base framing the welded capitals with ample white interior clearance."
          : "Classic unframed Roman flared serif monogram with wide open counters and generous white margin.",
    );
  }
  return `${basePrompt} ${extra.join(" ")}`;
}

function statusFor(event: ForgeEventV3): JobStatusV3 {
  switch (event.type) {
    case "compiling":
      return "COMPILING";
    case "forging":
      return "FORGING";
    case "auditing":
      return "AUDITING";
    case "retrying":
      return "RETRYING";
    case "watermarking":
      return "WATERMARKING";
    case "completed":
      return "COMPLETED";
    case "failed":
      return "FAILED";
    default:
      return "QUEUED";
  }
}

function sseFrame(event: ForgeEventV3): Uint8Array {
  return new TextEncoder().encode(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
}

function sseKeepaliveFrame(): Uint8Array {
  return new TextEncoder().encode(": ping\n\n");
}

function resolveArchetypeLabel(
  providedTitle: string | undefined,
  archetype: keyof typeof V3_ARCHETYPE_META,
  finial: FinialChoiceV3,
  initials: string,
): string {
  const canonical = archetypeLabelFor(archetype, finial, initials);
  if (!providedTitle) return canonical;
  if (isSingleLetter(initials) && /\b(?:asta compartida|enlazad[oa]?|ligadura|iniciales|monograma)\b/i.test(providedTitle)) {
    return canonical;
  }
  return providedTitle;
}

function proposalsFrom(
  gates: Map<number, { passed: boolean; index: number }>,
  jobId: string,
  prompts: readonly { archetype: keyof typeof V3_ARCHETYPE_META; title?: string; clientReasonEs?: string }[],
  finial: FinialChoiceV3,
  initials: string,
  school: SchoolV3,
): ForgeProposalV3[] {
  const proposals: ForgeProposalV3[] = [];
  prompts.forEach((prompt, slot) => {
    const gate = gates.get(slot);
    if (!gate?.passed) return;
    const archetype = prompt.archetype;
    const reasonEs = proposalReasonFor(archetype, finial, initials, prompt.clientReasonEs, school);
    proposals.push({
      renderId: `${jobId}-r${slot}`,
      slot,
      archetype,
      archetypeLabel: resolveArchetypeLabel(prompt.title, archetype, finial, initials),
      previewUrl: `/api/forge/preview/${jobId}-r${slot}`,
      scores: {
        legibility: Math.min(100, 60 + Math.round(gate.index * 0.4)),
        balance: Math.min(100, 55 + Math.round(gate.index * 0.4)),
        forgeability: gate.index,
      },
      forgeabilityIndex: gate.index,
      ...(reasonEs ? { clientReasonEs: reasonEs } : {}),
    });
  });
  return proposals;
}

async function runCachedSession(
  jobId: string,
  entries: SemanticCacheEntry[],
  finial: FinialChoiceV3,
  initials: string,
  school: SchoolV3,
  emit: (event: ForgeEventV3, persist?: boolean) => Promise<void>,
): Promise<ForgeProposalV3[]> {
  const at = Date.now();
  await emit(
    forgeEventSchema.parse({
      type: "compiling",
      jobId,
      at,
      progress: 100,
      message: "Recuperando una forja idéntica de la fragua",
    }),
  );

  await Promise.all(entries.map((entry) => putRender(`${jobId}-r${entry.slot}`, entry.maskBase64)));

  for (let ready = 1; ready <= entries.length; ready += 1) {
    await emit(
      forgeEventSchema.parse({ type: "watermarking", jobId, at: Date.now(), ready, total: 5 }),
      ready === entries.length,
    );
  }

  const proposals: ForgeProposalV3[] = entries.map((entry) => {
    const reasonEs = proposalReasonFor(
      entry.archetype,
      finial,
      initials,
      entry.clientReasonEs,
      school,
    );
    return {
      renderId: `${jobId}-r${entry.slot}`,
      slot: entry.slot,
      archetype: entry.archetype,
      archetypeLabel: resolveArchetypeLabel(entry.archetypeLabel, entry.archetype, finial, initials),
      previewUrl: `/api/forge/preview/${jobId}-r${entry.slot}`,
      scores: entry.scores,
      forgeabilityIndex: entry.forgeabilityIndex,
      ...(reasonEs ? { clientReasonEs: reasonEs } : {}),
    };
  });

  await emit(
    forgeEventSchema.parse({
      type: "completed",
      jobId,
      at: Date.now(),
      proposals,
      adaptedNote: false,
      cached: true,
    }),
  );
  return proposals;
}

async function runForgeSession(
  snapshot: ForgeJobSnapshot,
  request: ForgeSessionRequest,
  styleId: string,
  cacheKey: string | null,
  emit: (event: ForgeEventV3, persist?: boolean) => Promise<void>,
  referenceImage: DirectorReferenceImage | null,
  startedAt: number,
): Promise<SessionOutcome> {
  const jobId = snapshot.jobId;
  const now = () => Date.now();

  if (cacheKey && !request.fresh) {
    const cached = await readSemanticCache(cacheKey);
    if (cached) {
      const proposals = await runCachedSession(
        jobId,
        cached.entries,
        request.finial,
        request.initials,
        request.school,
        emit,
      );
      return {
        status: "COMPLETED",
        proposals: proposals.length,
        generated: 0,
        retries: 0,
        rejected: 0,
        cached: true,
        costEur: 0,
        renders: cached.entries.map((entry) => ({
          slot: entry.slot,
          archetype: entry.archetype,
          rasterKey: `${jobId}-r${entry.slot}`,
          rasterMaskBase64: entry.maskBase64,
          forgeabilityIndex: entry.forgeabilityIndex,
          clientReasonEs: proposals.find((item) => item.slot === entry.slot)?.clientReasonEs,
        })),
      };
    }
  }

  await emit(
    forgeEventSchema.parse({
      type: "compiling",
      jobId,
      at: now(),
      progress: 25,
      message: "Traduciendo el canon al lenguaje de forja",
    }),
  );

  const directorStartedAt = now();
  const sanitizedNote = sanitizeBlacksmithNote(request.blacksmithNote);
  const explorationSeed = request.fresh ? randomUUID().slice(0, 8) : null;
  const direction = await directStructures({ request, sanitizedNote, referenceImage, explorationSeed });
  const directorMs = now() - directorStartedAt;

  await emit(
    forgeEventSchema.parse({
      type: "compiling",
      jobId,
      at: now(),
      progress: 100,
      message: "Cinco arquetipos estructurales listos",
    }),
  );

  await emit(forgeEventSchema.parse({ type: "forging", jobId, at: now(), delivered: 0, total: 5, slot: 0 }));

  const recraftStartedAt = now();
  const rasters = await generateRecraftV4Batch(direction.prompts, styleId);
  const recraftMs = now() - recraftStartedAt;
  let generated = rasters.length;
  const rasterBySlot = new Map(rasters.map((raster) => [raster.slot, raster.png]));
  await emit(
    forgeEventSchema.parse({
      type: "forging",
      jobId,
      at: now(),
      delivered: rasters.length,
      total: 5,
      slot: Math.max(0, rasters.length - 1),
    }),
  );

  const evaluate = async (candidates: Map<number, Buffer>) => {
    const slots = [...candidates.keys()].sort((left, right) => left - right);
    const phaseA = await Promise.all(
      slots.map((slot) => auditRasterPhaseA(candidates.get(slot) as Buffer, { useCase: request.useCase })),
    );
    const phaseB = await auditRasterBatchPhaseB({
      images: slots.map((slot) => candidates.get(slot) as Buffer),
      initials: request.initials,
      finial: request.finial,
      school: request.school,
    });
    const verdictBySlot = new Map<
      number,
      { criticalPass: boolean; failedFlags: string[]; unwelded: boolean; score: number; reasons: string[] }
    >();
    phaseB?.items.forEach((item) => {
      const slot = slots[item.index];
      if (slot === undefined) return;
      verdictBySlot.set(slot, {
        criticalPass: item.criticalPass,
        failedFlags: item.failedFlags,
        unwelded: item.softFlags.includes("unwelded"),
        score: item.score,
        reasons: item.passed ? item.reasons : [...item.failedFlags, ...item.softFlags, ...item.reasons],
      });
    });
    const gates = new Map<number, SlotGate>();
    slots.forEach((slot, position) => {
      const audit = phaseA[position];
      const verdict = verdictBySlot.get(slot);
      const criticalPass = verdict ? verdict.criticalPass : true;
      const { severe, borderlineOnly } = gateSeverity(verdict?.failedFlags ?? [], audit.phaseA.passed);
      gates.set(slot, {
        passed: audit.phaseA.passed && criticalPass,
        index: audit.forgeabilityIndex,
        phaseAPassed: audit.phaseA.passed,
        criticalPass,
        score: verdict?.score ?? audit.forgeabilityIndex,
        severe,
        borderlineOnly,
        unwelded: verdict?.unwelded ?? false,
        rescued: false,
        reasons: [...audit.phaseA.reasons, ...(verdict?.reasons ?? [])],
      });
    });
    return gates;
  };

  const countPassed = (map: Map<number, SlotGate>) => [...map.values()].filter((gate) => gate.passed).length;

  const gateStartedAt = now();
  let gates = await evaluate(rasterBySlot);
  const gateMs = now() - gateStartedAt;
  let passedCount = countPassed(gates);
  await emit(forgeEventSchema.parse({ type: "auditing", jobId, at: now(), passed: passedCount, total: 5 }));

  const multiInitial = [...request.initials].length > 1;
  const retrySlots = [...gates.entries()]
    .filter(([slot, gate]) => {
      if (!gate.passed) return true;
      if (!multiInitial || !gate.unwelded) return false;
      const archetype = direction.prompts[slot]?.archetype;
      return (
        archetype === "ARQ_ASTA_COMPARTIDA" ||
        archetype === "ARQ_MONOGRAMA_ENLAZADO" ||
        archetype === "ARQ_ARCO_FORJA" ||
        archetype === "ARQ_SELLO_ANCLA"
      );
    })
    .map(([slot]) => slot);
  let retries = 0;
  let retryMs = 0;
  const withinRetryBudget = passedCount === 0 || now() - startedAt < RETRY_TIME_BUDGET_MS;
  if (retrySlots.length > 0 && withinRetryBudget) {
    const retryStartedAt = now();
    retries = retrySlots.length;
    for (let index = 0; index < retrySlots.length; index += 1) {
      const slot = retrySlots[index];
      await emit(
        forgeEventSchema.parse({ type: "retrying", jobId, at: now(), slot, attempt: 1 }),
        index === retrySlots.length - 1,
      );
    }
    const retryPrompts = retrySlots.map((slot) => {
      const archetype = direction.prompts[slot]?.archetype ?? direction.prompts[0].archetype;
      return {
        archetype,
        prompt: retryPromptFor(
          direction.prompts[slot]?.prompt ?? direction.prompts[0].prompt,
          gates.get(slot),
          request.school,
          request.initials,
          archetype,
          request.finial,
        ),
      };
    });
    const retried = await generateRecraftV4Batch(retryPrompts, styleId);
    generated += retried.length;
    const retriedBySlot = new Map<number, Buffer>();
    retried.forEach((raster, index) => {
      const slot = retrySlots[index];
      if (slot === undefined) return;
      retriedBySlot.set(slot, raster.png);
    });
    const retriedGates = retriedBySlot.size > 0 ? await evaluate(retriedBySlot) : new Map<number, SlotGate>();
    for (const slot of retrySlots) {
      const previous = gates.get(slot);
      const next = retriedGates.get(slot);
      const retriedPng = retriedBySlot.get(slot);
      if (!previous || !next || !retriedPng) continue;
      if (next.passed) {
        if (!previous.passed || !next.unwelded || next.score >= previous.score) {
          gates.set(slot, next);
          rasterBySlot.set(slot, retriedPng);
        }
        continue;
      }
      if (previous.passed) continue;
      const rescourable = [previous, next].filter(
        (gate) => gate.phaseAPassed && !gate.severe && gate.borderlineOnly,
      );
      const best = rescourable.reduce<SlotGate | null>(
        (winner, gate) => (!winner || gate.score > winner.score ? gate : winner),
        null,
      );
      if (!best) continue;
      if (best === next) rasterBySlot.set(slot, retriedPng);
      gates.set(slot, { ...best, passed: true, criticalPass: true, rescued: true });
    }
    passedCount = countPassed(gates);
    retryMs = now() - retryStartedAt;
    await emit(forgeEventSchema.parse({ type: "auditing", jobId, at: now(), passed: passedCount, total: 5 }));
  }

  const approved = [...gates.entries()].filter(([, gate]) => gate.passed);
  const rejected = [...gates.values()].filter((gate) => !gate.passed).length;
  const costEur = estimateSessionCostEur({ images: generated, audited: 1 });

  if (approved.length === 0) {
    console.info(
      `[forge-session] job=${jobId} status=FAILED directorMs=${directorMs} recraftMs=${recraftMs} gateMs=${gateMs} retryMs=${retryMs} totalMs=${now() - startedAt}`,
    );
    await emit(
      forgeEventSchema.parse({
        type: "failed",
        jobId,
        at: now(),
        code: "QUALITY_REJECTED",
        message: "Las cinco láminas han sido rechazadas por el Quality Gate. No se ha consumido tu cupo.",
      }),
    );
    return { status: "FAILED", proposals: 0, generated, retries, rejected, cached: false, costEur };
  }

  const postStartedAt = now();
  const maskBySlot = new Map<number, Buffer>();
  await Promise.all(
    approved.map(async ([slot]) => {
      const png = rasterBySlot.get(slot);
      if (!png) return;
      const mask = await buildTransparentMask(png);
      maskBySlot.set(slot, mask);
      await Promise.all([
        putRender(`${jobId}-r${slot}`, mask.toString("base64")),
        canPersistMaster() ? saveMasterPng(`${jobId}-r${slot}`, png).catch(() => undefined) : Promise.resolve(),
      ]);
    }),
  );
  const postMs = now() - postStartedAt;
  const droppedSlots = [...gates.entries()]
    .filter(([, gate]) => !gate.passed)
    .map(([slot, gate]) => `s${slot}(${gate.reasons.slice(0, 2).join("|") || "gate"})`)
    .join(",");
  console.info(
    `[forge-session] job=${jobId} status=COMPLETED approved=${approved.length}/5 directorMs=${directorMs} recraftMs=${recraftMs} gateMs=${gateMs} retryMs=${retryMs} postMs=${postMs} totalMs=${now() - startedAt}${droppedSlots ? ` dropped=${droppedSlots}` : ""}`,
  );

  for (let ready = 1; ready <= approved.length; ready += 1) {
    await emit(
      forgeEventSchema.parse({ type: "watermarking", jobId, at: now(), ready, total: 5 }),
      ready === approved.length,
    );
  }

  const proposals = proposalsFrom(
    gates,
    jobId,
    direction.prompts,
    request.finial,
    request.initials,
    request.school,
  );
  await emit(
    forgeEventSchema.parse({
      type: "completed",
      jobId,
      at: now(),
      proposals,
      adaptedNote: direction.adaptedNote,
      cached: false,
    }),
  );

  const persistedRenders: ForgeRenderPersistInput[] = [];
  for (const proposal of proposals) {
    const mask = maskBySlot.get(proposal.slot);
    if (!mask) continue;
    persistedRenders.push({
      slot: proposal.slot,
      archetype: proposal.archetype,
      rasterKey: proposal.renderId,
      rasterMaskBase64: mask.toString("base64"),
      forgeabilityIndex: proposal.forgeabilityIndex,
      clientReasonEs: proposal.clientReasonEs,
      qualityGate: gates.get(proposal.slot) ?? null,
    });
  }

  if (cacheKey && !request.fresh) {
    const entries: SemanticCacheEntry[] = [];
    for (const [slot] of approved) {
      const proposal = proposals.find((item) => item.slot === slot);
      const mask = maskBySlot.get(slot);
      if (!proposal || !mask) continue;
      entries.push({
        slot,
        archetype: proposal.archetype,
        ...(proposal.archetypeLabel ? { archetypeLabel: proposal.archetypeLabel } : {}),
        forgeabilityIndex: proposal.forgeabilityIndex,
        scores: proposal.scores,
        maskBase64: mask.toString("base64"),
        ...(proposal.clientReasonEs ? { clientReasonEs: proposal.clientReasonEs } : {}),
      });
    }
    if (entries.length === 5) {
      await writeSemanticCache(cacheKey, { version: SEMANTIC_CACHE_VERSION, entries });
    }
  }

  return {
    status: "COMPLETED",
    proposals: proposals.length,
    generated,
    retries,
    rejected,
    cached: false,
    costEur,
    renders: persistedRenders,
  };
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const rawBody =
    body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  let referenceImage: DirectorReferenceImage | null = null;
  let forgeBody: unknown = body;
  if (rawBody && rawBody.referenceImage !== undefined) {
    const parsedReference = parseReferenceImage(rawBody.referenceImage);
    if (!parsedReference.image) {
      return NextResponse.json(
        { error: parsedReference.error ?? REFERENCE_IMAGE_MIME_ERROR },
        { status: 400, headers: NO_STORE },
      );
    }
    referenceImage = parsedReference.image;
    const rest: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(rawBody)) {
      if (key !== "referenceImage") rest[key] = value;
    }
    forgeBody = rest;
  }
  const parsed = forgeSessionRequestSchema.safeParse(forgeBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos de forja no válidos", issues: parsed.error.issues.map((issue) => issue.message) },
      { status: 400, headers: NO_STORE },
    );
  }

  if (await isForgeKillSwitchActive()) {
    return NextResponse.json(
      { error: "La fragua está en pausa de mantenimiento. Vuelve en unas horas." },
      { status: 503, headers: NO_STORE },
    );
  }

  const imageProvider = forgeImageProvider();
  const styleId = recraftV4StyleId(parsed.data.school) ?? "";
  if (imageProvider === "gemini") {
    if (!geminiApiKey()) {
      return NextResponse.json(
        { error: "La fragua no está disponible: falta la clave de Gemini. No se ha consumido tu cupo." },
        { status: 502, headers: NO_STORE },
      );
    }
  } else if (!process.env.RECRAFT_API_KEY?.trim()) {
    return NextResponse.json(
      { error: "La fragua no está disponible: falta la clave de Recraft. No se ha consumido tu cupo." },
      { status: 502, headers: NO_STORE },
    );
  }

  const adminSession = isAdminRequest(request);
  const sessionLimitKey = deviceKey(request, "forge-sesion");
  let consumedLimit: RateLimitResult | null = null;
  if (!adminSession) {
    const limit = await rateLimit(sessionLimitKey, forgeSessionDailyLimit(), FORGE_SESSION_WINDOW_SECONDS);
    if (!limit.success) {
      return NextResponse.json(
        {
          error: "Ya has forjado tu sesión gratuita de hoy. Vuelve mañana o solicita una revisión profesional.",
          retryAt: limit.resetAt,
        },
        {
          status: 429,
          headers: {
            ...NO_STORE,
            "Retry-After": String(Math.max(1, Math.ceil((limit.resetAt - Date.now()) / 1000))),
          },
        },
      );
    }
    consumedLimit = limit;
  }

  const forgeUserSession = await resolveSessionForForge(request);
  const jobId = randomUUID();
  const at = Date.now();
  const snapshot: ForgeJobSnapshot = {
    jobId,
    status: "QUEUED",
    events: [],
    proposals: [],
    adaptedNote: false,
    createdAt: at,
    updatedAt: at,
  };
  await Promise.all([
    saveJob(snapshot),
    putJobContext({
      jobId,
      initials: parsed.data.initials,
      profile: parsed.data.profile,
      useCase: parsed.data.useCase,
      school: parsed.data.school,
      architecture: parsed.data.architecture,
      finial: parsed.data.finial,
      strokeCharacter: parsed.data.strokeCharacter,
    }),
    recordForgeJob({
      jobId,
      userId: forgeUserSession?.userId ?? null,
      initials: parsed.data.initials,
      profile: parsed.data.profile,
      useCase: parsed.data.useCase,
      school: parsed.data.school,
      architecture: parsed.data.architecture,
      finial: parsed.data.finial,
      strokeCharacter: parsed.data.strokeCharacter,
      blacksmithNote: parsed.data.blacksmithNote,
      status: "QUEUED",
      archetypes: [],
      costEur: 0,
      retries: 0,
      error: null,
    }),
  ]);

  const cacheKey = referenceImage ? null : semanticCacheKey(parsed.data);
  const startedAt = Date.now();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let outcome: SessionOutcome = {
        status: "FAILED",
        proposals: 0,
        generated: 0,
        retries: 0,
        rejected: 0,
        cached: false,
        costEur: 0,
      };

      const emit = async (event: ForgeEventV3, persist = true) => {
        controller.enqueue(sseFrame(event));
        snapshot.events.push(event);
        snapshot.status = statusFor(event);
        snapshot.updatedAt = event.at;
        if (event.type === "completed") {
          snapshot.proposals = event.proposals;
          snapshot.adaptedNote = event.adaptedNote;
        }
        if (persist) await saveJob(snapshot);
      };

      const keepalive = setInterval(() => {
        try {
          controller.enqueue(sseKeepaliveFrame());
        } catch {
          return;
        }
      }, SSE_KEEPALIVE_MS);
      keepalive.unref?.();

      try {
        outcome = await runForgeSession(snapshot, parsed.data, styleId, cacheKey, emit, referenceImage, startedAt);
      } catch (error) {
        const code = error instanceof RecraftV4Error ? "RECRAFT_UNAVAILABLE" : "QUALITY_REJECTED";
        const message =
          error instanceof RecraftV4Error
            ? "La fragua no ha devuelto las láminas. No se ha consumido tu cupo; reinténtalo en unos segundos."
            : "La auditoría de forja no ha podido completarse. No se ha consumido tu cupo.";
        await emit(forgeEventSchema.parse({ type: "failed", jobId, at: Date.now(), code, message }));
        outcome = { status: "FAILED", proposals: 0, generated: 0, retries: 0, rejected: 0, cached: false, costEur: 0 };
      } finally {
        clearInterval(keepalive);
        if (consumedLimit && outcome.status !== "COMPLETED") {
          await releaseRateLimit(sessionLimitKey, consumedLimit.backend);
        }
        await recordForgeJob({
          jobId,
          userId: forgeUserSession?.userId ?? null,
          initials: parsed.data.initials,
          profile: parsed.data.profile,
          useCase: parsed.data.useCase,
          school: parsed.data.school,
          architecture: parsed.data.architecture,
          finial: parsed.data.finial,
          strokeCharacter: parsed.data.strokeCharacter,
          blacksmithNote: parsed.data.blacksmithNote,
          status: snapshot.status,
          archetypes: snapshot.proposals.map((proposal) => proposal.archetype),
          costEur: outcome.costEur,
          retries: outcome.retries,
          error: outcome.status === "FAILED" ? "forge_session_failed" : null,
          renders: outcome.renders,
        });
        await recordAiTelemetry({
          jobId,
          provider: imageProvider,
          operation: "forge_session",
          model: imageProvider === "gemini" ? (process.env.GEMINI_IMAGE_MODEL?.trim() || GEMINI_IMAGE_MODEL) : RECRAFT_V4_MODEL,
          status: outcome.status,
          latencyMs: Date.now() - startedAt,
          costEur: outcome.costEur,
          detail: {
            generated: outcome.generated,
            retries: outcome.retries,
            rejected: outcome.rejected,
            proposals: outcome.proposals,
            cached: outcome.cached,
          },
        });
        controller.close();
      }
    },
  });

  const response = new NextResponse(stream, {
    status: 200,
    headers: {
      ...NO_STORE,
      "Content-Type": "text/event-stream; charset=utf-8",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
  return forgeUserSession?.cookieValue ? applyVerifiedSessionCookie(response, forgeUserSession.cookieValue) : response;
}

export async function GET() {
  return NextResponse.json(
    { error: "Método no permitido", hint: "Usa POST para abrir una sesión o GET /api/forge/sessions/[jobId]." },
    { status: 405, headers: { ...NO_STORE, Allow: "POST" } },
  );
}
