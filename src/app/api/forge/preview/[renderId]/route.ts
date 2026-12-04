import { NextResponse } from "next/server";
import { getRender } from "@/lib/forge/jobStore";
import { renderMaskPreview } from "@/lib/forge-engine/raster";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
} as const;

export async function GET(_request: Request, context: { params: Promise<{ renderId: string }> }) {
  const { renderId } = await context.params;
  if (!/^[a-zA-Z0-9-]{8,80}$/.test(renderId)) {
    return NextResponse.json({ error: "Lámina no válida" }, { status: 400, headers: NO_STORE });
  }

  const mask = await getRender(renderId);
  if (!mask) {
    return NextResponse.json(
      { error: "La lámina ha caducado. Abre una nueva forja." },
      { status: 404, headers: NO_STORE },
    );
  }

  const png = await renderMaskPreview(mask, { width: 720, format: "png", backdrop: "hierro", flatInk: true });
  return new NextResponse(new Uint8Array(png), {
    status: 200,
    headers: {
      ...NO_STORE,
      "Content-Type": "image/png",
      "Content-Disposition": 'inline; filename="mi-hierro-propuesta.png"',
    },
  });
}
