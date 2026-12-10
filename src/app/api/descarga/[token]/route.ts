import { NextResponse } from "next/server";
import { getPersistedForgeJobById, getPersistedRenderMask } from "@/lib/forge/forgePersistence";
import { getJob, getRender } from "@/lib/forge/jobStore";
import { readMasterPng } from "@/lib/storage/masterStore";
import { getStore } from "@/lib/store";
import { getCommercialSku, isCommercialSku } from "@/lib/stripe/catalog";
import { verifyDownloadToken } from "@/lib/security/tokens";
import { buildDeliveryZip, buildV3DeliveryZip, type V3ZipBatchRender } from "@/lib/stripe/zip";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" } as const;

async function loadRenderRaster(renderId: string): Promise<Buffer | null> {
  return (
    (await readMasterPng(renderId).catch(() => null)) ??
    (await getRender(renderId)) ??
    (await getPersistedRenderMask(renderId))
  );
}

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const verification = verifyDownloadToken(token);
  if (!verification.ok) {
    return NextResponse.json({ error: "Enlace no válido o caducado." }, { status: 403, headers: NO_STORE });
  }

  const store = await getStore();
  const order = await store.getOrder(verification.payload.o);
  if (!order || order.status !== "paid") {
    return NextResponse.json({ error: "El pago no está confirmado." }, { status: 403, headers: NO_STORE });
  }

  if (order.product === "similarity") {
    return NextResponse.json(
      { error: "El Informe de Similitud se envía por correo tras la revisión (24-48 h)." },
      { status: 409, headers: NO_STORE },
    );
  }

  const meta = order.metadata ?? {};
  const isV3 = meta.engineVersion === "v3" && typeof meta.renderId === "string";

  if (isV3) {
    const renderId = meta.renderId as string;
    const sku = isCommercialSku(meta.sku) ? meta.sku : "PACK_TALLER";
    const forgeSessionId =
      typeof meta.forgeSessionId === "string" ? meta.forgeSessionId : renderId.replace(/-r\d+(?:-u\d+)?$/, "");
    const initials = typeof meta.initials === "string" ? meta.initials : "MH";
    const school = typeof meta.school === "string" ? meta.school : "TRADICIONAL";
    const forgeabilityIndex = typeof meta.forgeabilityIndex === "number" ? meta.forgeabilityIndex : null;

    const masterPng = await loadRenderRaster(renderId);
    if (!masterPng) {
      return NextResponse.json({ error: "El diseño asociado no está disponible." }, { status: 404, headers: NO_STORE });
    }

    const batchRenders: V3ZipBatchRender[] = [];
    if (getCommercialSku(sku).includesFullBatch) {
      const [persistedJob, activeJob] = await Promise.all([
        getPersistedForgeJobById(forgeSessionId),
        getJob(forgeSessionId),
      ]);
      const items =
        persistedJob?.renders.map((item) => ({
          slot: item.slot,
          renderId: item.renderId,
          archetype: item.archetype,
        })) ??
        activeJob?.proposals.map((item) => ({
          slot: item.slot,
          renderId: item.renderId,
          archetype: item.archetype,
        })) ??
        [];
      const seenIds = new Set<string>();
      for (const item of items) {
        if (item.renderId === renderId || seenIds.has(item.renderId)) continue;
        seenIds.add(item.renderId);
        const png = await loadRenderRaster(item.renderId);
        if (png) {
          batchRenders.push({
            slot: item.slot,
            renderId: item.renderId,
            archetype: item.archetype,
            png,
          });
        }
      }
    }

    const { filename, buffer } = await buildV3DeliveryZip({
      sku,
      renderId,
      forgeSessionId,
      initials,
      school,
      forgeabilityIndex,
      masterPng,
      batchRenders,
    });

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(buffer.byteLength),
        ...NO_STORE,
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const design = order.designId ? await store.getDesign(order.designId) : null;
  if (!design) {
    return NextResponse.json({ error: "El diseño asociado no está disponible." }, { status: 404, headers: NO_STORE });
  }

  const { filename, buffer } = await buildDeliveryZip(design);

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Content-Length": String(buffer.byteLength),
      ...NO_STORE,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
