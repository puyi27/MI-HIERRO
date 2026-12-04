import { NextResponse } from "next/server";
import { listUserForgeJobs } from "@/lib/forge/forgePersistence";
import { resolveVerifiedUser } from "@/lib/security/userAuth";
import { getStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" } as const;

export async function GET(request: Request) {
  const user = await resolveVerifiedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Inicia sesión para consultar tus hierros guardados." }, { status: 401, headers: NO_STORE });
  }

  try {
    const store = await getStore();
    const [jobs, legacyDesigns] = await Promise.all([
      listUserForgeJobs(user.id, 30),
      store.listDesignsForUser(user.id, 20),
    ]);

    return NextResponse.json(
      {
        user: {
          email: user.email,
          name: user.name,
          activePack: user.activePack,
        },
        jobs,
        designs: legacyDesigns.map((design) => ({
          id: design.id,
          initials: design.initials,
          style: design.style,
          profile: design.profile,
          remate: design.remate,
          createdAt: design.createdAt,
          previewUrl: `/api/preview?id=${encodeURIComponent(design.id)}`,
          storyUrl: `/api/story?id=${encodeURIComponent(design.id)}`,
        })),
      },
      { status: 200, headers: NO_STORE },
    );
  } catch {
    return NextResponse.json(
      { error: "No se han podido recuperar tus hierros guardados." },
      { status: 500, headers: NO_STORE },
    );
  }
}
