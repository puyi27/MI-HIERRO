import type { Metadata } from "next";
import { cookies } from "next/headers";
import { EmailAuthForm } from "@/components/auth/EmailAuthForm";
import { SavedForgesClient } from "@/components/auth/SavedForgesClient";
import { listUserForgeJobs } from "@/lib/forge/forgePersistence";
import { SESSION_COOKIE, verifySessionCookieValue } from "@/lib/security/session";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mis hierros guardados",
  description: "Consulta tus hierros forjados, vuelve a ver sus láminas y descarga la tarjeta Story 9:16.",
  robots: { index: false, follow: false },
};

export default async function MisHierrosPage() {
  const cookieStore = await cookies();
  const token = verifySessionCookieValue(cookieStore.get(SESSION_COOKIE)?.value);

  if (token) {
    try {
      const store = await getStore();
      const user = await store.getForgeUserByToken(token);
      if (user?.email) {
        const [jobs, legacyDesigns] = await Promise.all([
          listUserForgeJobs(user.id, 30),
          store.listDesignsForUser(user.id, 20),
        ]);
        return (
          <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
            <SavedForgesClient
              user={{ email: user.email, name: user.name, activePack: user.activePack }}
              jobs={jobs}
              designs={legacyDesigns.map((design) => ({
                id: design.id,
                initials: design.initials,
                style: design.style,
                profile: design.profile,
                remate: design.remate,
                createdAt: design.createdAt,
                previewUrl: `/api/preview?id=${encodeURIComponent(design.id)}`,
                storyUrl: `/api/story?id=${encodeURIComponent(design.id)}`,
              }))}
            />
          </div>
        );
      }
    } catch {
      return (
        <div className="mx-auto w-full max-w-lg px-5 py-12 sm:px-8 sm:py-16">
          <EmailAuthForm initialError="almacen_no_disponible" />
        </div>
      );
    }
  }

  return (
    <div className="mx-auto w-full max-w-lg px-5 py-12 sm:px-8 sm:py-16">
      <EmailAuthForm />
    </div>
  );
}
