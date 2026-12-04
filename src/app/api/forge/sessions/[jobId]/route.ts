import { NextResponse } from "next/server";
import { getJob } from "@/lib/forge/jobStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" } as const;

export async function GET(_request: Request, context: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await context.params;
  if (!/^[a-zA-Z0-9-]{8,64}$/.test(jobId)) {
    return NextResponse.json({ error: "Sesión no válida" }, { status: 400, headers: NO_STORE });
  }

  const snapshot = await getJob(jobId);
  if (!snapshot) {
    return NextResponse.json(
      { error: "La sesión ha caducado o no existe. Abre una nueva forja." },
      { status: 404, headers: NO_STORE },
    );
  }

  return NextResponse.json(snapshot, { status: 200, headers: NO_STORE });
}
