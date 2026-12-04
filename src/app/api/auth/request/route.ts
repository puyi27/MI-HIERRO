import { NextResponse } from "next/server";
import { z } from "zod";
import { sendEmail } from "@/lib/email/send";
import { magicLoginEmail } from "@/lib/email/templates";
import { isServerlessRuntime } from "@/lib/runtime";
import { clientKey, rateLimit } from "@/lib/security/rate-limit";
import { issueLoginChallenge, normalizeAuthEmail } from "@/lib/security/userAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" } as const;

const requestSchema = z.object({
  email: z.string().trim().email("Introduce un correo electrónico válido.").max(180),
  next: z.string().max(120).optional(),
});

function appOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (configured && /^https?:\/\//i.test(configured)) return configured;
  return new URL(request.url).origin;
}

export async function POST(request: Request) {
  const limit = await rateLimit(clientKey(request, "auth-request"), 5, 900);
  if (!limit.success) {
    return NextResponse.json(
      { error: "Demasiadas solicitudes. Espera unos minutos antes de pedir otro enlace." },
      { status: 429, headers: NO_STORE },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Correo no válido." },
      { status: 400, headers: NO_STORE },
    );
  }

  const email = normalizeAuthEmail(parsed.data.email);
  const challenge = await issueLoginChallenge(email);
  const verifyUrl = new URL("/api/auth/verify", appOrigin(request));
  verifyUrl.searchParams.set("token", challenge.token);
  if (parsed.data.next) verifyUrl.searchParams.set("next", parsed.data.next);

  const delivery = await sendEmail({
    to: email,
    ...magicLoginEmail(verifyUrl.toString(), challenge.code),
  });

  if (isServerlessRuntime() && delivery.simulated) {
    return NextResponse.json(
      {
        error: "No se pudo enviar el correo ahora mismo. Revisa RESEND_API_KEY y RESEND_FROM_EMAIL en el servidor.",
      },
      { status: 503, headers: NO_STORE },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      email,
      simulated: delivery.simulated,
      ...(process.env.NODE_ENV !== "production" && delivery.simulated ? { devCode: challenge.code } : {}),
    },
    { status: 200, headers: NO_STORE },
  );
}
