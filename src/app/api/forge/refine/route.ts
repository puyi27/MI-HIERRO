import { NextResponse } from "next/server";
import sharp from "sharp";
import { buildInpaintMaskForAction } from "@/lib/ai/inpaintMaskGenerator";
import { buildTransparentMask } from "@/lib/ai/recraft";
import { RecraftV4Error } from "@/lib/ai/recraftV4Client";
import {
  isRecraftV3RefineModel,
  refineImageToImage,
  refineInpaint,
  refineModel,
  refinePrompt,
  refineVariate,
  recraftV3StyleId,
} from "@/lib/ai/recraftRefineClient";
import {
  estimateRefineCostEur,
  isForgeKillSwitchActive,
  recordAiTelemetry,
  recordRefinedRender,
} from "@/lib/forge/forgePersistence";
import { getJob, getJobContext, getRender, putRender } from "@/lib/forge/jobStore";
import { consumeRefinement, releaseRefinement } from "@/lib/forge/refineQuota";
import { isAdminRequest } from "@/lib/security/admin";
import { V3_REFINEMENT_META, refinementRequestSchema } from "@/types/forgeV3";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const NO_STORE = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
} as const;

function refinedRenderId(jobId: string): string {
  return `${jobId}-u1`;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = refinementRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Ajuste no válido", issues: parsed.error.issues.map((issue) => issue.message) },
      { status: 400, headers: NO_STORE },
    );
  }

  const { jobId, renderId, action } = parsed.data;
  if (!renderId.startsWith(`${jobId}-r`)) {
    return NextResponse.json({ error: "La lámina no pertenece a esta forja." }, { status: 400, headers: NO_STORE });
  }

  if (await isForgeKillSwitchActive()) {
    return NextResponse.json(
      { error: "La fragua está en pausa de mantenimiento. Vuelve en unas horas." },
      { status: 503, headers: NO_STORE },
    );
  }

  const job = await getJob(jobId);
  if (!job) {
    return NextResponse.json(
      { error: "La sesión ha caducado o no existe. Abre una nueva forja." },
      { status: 404, headers: NO_STORE },
    );
  }

  if (job.status !== "COMPLETED") {
    return NextResponse.json(
      { error: "La forja todavía no ha terminado. Espera a las cinco propuestas." },
      { status: 409, headers: NO_STORE },
    );
  }

  const proposal = job.proposals.find((item) => item.renderId === renderId);
  if (!proposal) {
    return NextResponse.json({ error: "Esa propuesta ya no está disponible." }, { status: 404, headers: NO_STORE });
  }

  const context = await getJobContext(jobId);
  if (!context) {
    return NextResponse.json({ error: "El contexto de la forja ha caducado. Abre una nueva forja." }, { status: 409, headers: NO_STORE });
  }

  const storedMask = await getRender(renderId);
  if (!storedMask) {
    return NextResponse.json({ error: "La lámina ha caducado. Abre una nueva forja." }, { status: 404, headers: NO_STORE });
  }

  if (!process.env.RECRAFT_API_KEY?.trim()) {
    return NextResponse.json(
      { error: "La fragua no está disponible: falta la clave de Recraft. No se ha consumido tu ajuste." },
      { status: 502, headers: NO_STORE },
    );
  }

  const endpoint = V3_REFINEMENT_META[action].endpoint;
  const v3StyleId = recraftV3StyleId(context.school);
  const needsV3Style = endpoint === "inpaint" || (endpoint === "imageToImage" && isRecraftV3RefineModel());
  if (needsV3Style && !v3StyleId) {
    return NextResponse.json(
      { error: "La escuela elegida no tiene style_id de Recraft V3 configurado para retoques." },
      { status: 502, headers: NO_STORE },
    );
  }

  const adminSession = isAdminRequest(request);
  const quota = adminSession
    ? { success: true, remaining: 99, resetAt: Date.now() + 86400 * 1000, backend: "memory" as const }
    : await consumeRefinement(jobId);
  if (!quota.success) {
    return NextResponse.json(
      {
        error: "Ya has usado tu ajuste gratuito de esta forja. Desbloquea el resto con la descarga de forja.",
        retryAt: quota.resetAt,
      },
      {
        status: 429,
        headers: {
          ...NO_STORE,
          "Retry-After": String(Math.max(1, Math.ceil((quota.resetAt - Date.now()) / 1000))),
        },
      },
    );
  }

  const startedAt = Date.now();
  const prompt = refinePrompt(action, context.initials);

  try {
    const source = await sharp(storedMask).flatten({ background: "#FFFFFF" }).png().toBuffer();
    let png: Buffer;

    switch (action) {
      case "THICKER":
      case "THINNER":
      case "CLEANER":
        png = await refineImageToImage({
          prompt,
          image: source,
          action,
          v3StyleId: isRecraftV3RefineModel() ? v3StyleId : null,
        });
        break;
      case "VARIATE":
        png = await refineVariate(source);
        break;
      default: {
        const styleId = v3StyleId;
        if (!styleId) throw new RecraftV4Error(0, "RECRAFT_STYLE_V3 no configurado");
        const mask = await buildInpaintMaskForAction(source, action, context.finial);
        png = await refineInpaint({ prompt, image: source, mask, styleId });
        break;
      }
    }

    const mask = await buildTransparentMask(png);
    const newRenderId = refinedRenderId(jobId);
    const maskBase64 = mask.toString("base64");
    await putRender(newRenderId, maskBase64);
    await recordRefinedRender(jobId, {
      slot: 100,
      archetype: proposal.archetype,
      rasterKey: newRenderId,
      rasterMaskBase64: maskBase64,
      forgeabilityIndex: proposal.forgeabilityIndex,
      clientReasonEs: proposal.clientReasonEs,
    });

    await recordAiTelemetry({
      jobId,
      provider: "recraft",
      operation: `refine_${endpoint}`,
      model: endpoint === "inpaint" ? "recraftv3" : refineModel(),
      status: "COMPLETED",
      latencyMs: Date.now() - startedAt,
      costEur: estimateRefineCostEur(),
      detail: { action, renderId: newRenderId },
    });

    return NextResponse.json(
      {
        renderId: newRenderId,
        previewUrl: `/api/forge/preview/${newRenderId}`,
        action,
        remaining: quota.remaining,
      },
      { status: 200, headers: NO_STORE },
    );
  } catch (error) {
    console.error("[forge-refine] upstream_error", {
      action,
      endpoint,
      status: error instanceof RecraftV4Error ? error.status : 0,
      detail: error instanceof RecraftV4Error ? error.detail.slice(0, 200) : "unknown",
    });
    if (!adminSession) await releaseRefinement(jobId);
    await recordAiTelemetry({
      jobId,
      provider: "recraft",
      operation: `refine_${endpoint}`,
      model: endpoint === "inpaint" ? "recraftv3" : refineModel(),
      status: "FAILED",
      latencyMs: Date.now() - startedAt,
      costEur: 0,
      detail: { action, upstream: error instanceof RecraftV4Error ? error.status : 0 },
    });
    return NextResponse.json(
      { error: "La fragua no ha podido completar el ajuste. No se ha consumido tu ajuste gratuito." },
      { status: 502, headers: NO_STORE },
    );
  }
}

export async function GET() {
  return NextResponse.json(
    { error: "Método no permitido", hint: "Usa POST con jobId, renderId y action." },
    { status: 405, headers: { ...NO_STORE, Allow: "POST" } },
  );
}
