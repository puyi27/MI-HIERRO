import { NextResponse } from "next/server";
import { z } from "zod";
import { clientKey, rateLimit } from "@/lib/security/rate-limit";
import {
  applyVerifiedSessionCookie,
  completeEmailSignIn,
  consumeLoginCode,
  consumeLoginToken,
  safeRedirectPath,
} from "@/lib/security/userAuth";
import { getStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" } as const;

const codeSchema = z.object({
  email: z.string().trim().email("Introduce tu correo electrónico.").max(180),
  code: z.string().trim().regex(/^\d{6}$/, "El código debe tener 6 dígitos."),
});

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token") ?? "";
  const nextPath = safeRedirectPath(url.searchParams.get("next"));

  const email = await consumeLoginToken(token);
  if (!email) {
    const failedUrl = new URL("/entrar?error=enlace_caducado", url.origin);
    return NextResponse.redirect(failedUrl, { status: 302, headers: NO_STORE });
  }

  try {
    const store = await getStore();
    const { cookieValue } = await completeEmailSignIn(request, store, email);
    const response = NextResponse.redirect(new URL(nextPath, url.origin), { status: 302, headers: NO_STORE });
    return applyVerifiedSessionCookie(response, cookieValue);
  } catch {
    return NextResponse.redirect(new URL("/entrar?error=almacen_no_disponible", url.origin), {
      status: 302,
      headers: NO_STORE,
    });
  }
}

export async function POST(request: Request) {
  const limit = await rateLimit(clientKey(request, "auth-verify"), 10, 900);
  if (!limit.success) {
    return NextResponse.json(
      { error: "Demasiados intentos. Pide un nuevo código en unos minutos." },
      { status: 429, headers: NO_STORE },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = codeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Código no válido." },
      { status: 400, headers: NO_STORE },
    );
  }

  const verifiedEmail = await consumeLoginCode(parsed.data.email, parsed.data.code);
  if (!verifiedEmail) {
    return NextResponse.json(
      { error: "Código incorrecto o caducado. Solicita uno nuevo." },
      { status: 401, headers: NO_STORE },
    );
  }

  try {
    const store = await getStore();
    const { user, cookieValue } = await completeEmailSignIn(request, store, verifiedEmail);
    const response = NextResponse.json({ ok: true, email: user.email }, { status: 200, headers: NO_STORE });
    return applyVerifiedSessionCookie(response, cookieValue);
  } catch {
    return NextResponse.json(
      { error: "La base de datos no está disponible para guardar tu sesión. Revisa DATABASE_URL." },
      { status: 503, headers: NO_STORE },
    );
  }
}
