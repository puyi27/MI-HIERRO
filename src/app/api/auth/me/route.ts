import { NextResponse } from "next/server";
import { resolveVerifiedUser } from "@/lib/security/userAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" } as const;

export async function GET(request: Request) {
  const user = await resolveVerifiedUser(request);
  if (!user) {
    return NextResponse.json({ authenticated: false, email: null, name: null }, { status: 200, headers: NO_STORE });
  }
  return NextResponse.json(
    {
      authenticated: true,
      email: user.email,
      name: user.name,
      activePack: user.activePack,
    },
    { status: 200, headers: NO_STORE },
  );
}
