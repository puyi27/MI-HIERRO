import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/security/userAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" } as const;

export async function POST() {
  const response = NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
  return clearSessionCookie(response);
}
