import { NextResponse } from "next/server";
import { getRender } from "@/lib/forge/jobStore";
import { parseStoryMaterialQuery } from "@/lib/forge/materialScenes";
import { renderStoryCard } from "@/lib/forge/storyCard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const NO_STORE = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
} as const;

export async function GET(request: Request, context: { params: Promise<{ renderId: string }> }) {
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

  const materialOptions = parseStoryMaterialQuery(new URL(request.url));
  const png = await renderStoryCard(mask, materialOptions);
  return new NextResponse(new Uint8Array(png), {
    status: 200,
    headers: {
      ...NO_STORE,
      "Content-Type": "image/png",
      "Content-Disposition": 'inline; filename="mi-hierro-story.png"',
    },
  });
}
