import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { EmailAuthForm } from "@/components/auth/EmailAuthForm";
import { SESSION_COOKIE, verifySessionCookieValue } from "@/lib/security/session";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Entrar · Mis hierros",
  description: "Accede con tu correo electrónico para guardar y recuperar tus diseños de hierro ganadero.",
  robots: { index: false, follow: false },
};

export default async function EntrarPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const cookieStore = await cookies();
  const token = verifySessionCookieValue(cookieStore.get(SESSION_COOKIE)?.value);

  if (token) {
    try {
      const store = await getStore();
      const user = await store.getForgeUserByToken(token);
      if (user?.email) redirect("/mis-hierros");
    } catch {
      redirect("/mis-hierros");
    }
  }

  return (
    <div className="mx-auto w-full max-w-lg px-5 py-12 sm:px-8 sm:py-16">
      <EmailAuthForm initialError={params.error ?? null} />
    </div>
  );
}
