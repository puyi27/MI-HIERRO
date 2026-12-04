"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Download, LogOut, Plus } from "lucide-react";
import type { SavedForgeJobRecord } from "@/lib/forge/forgePersistence";

interface SavedLegacyDesign {
  id: string;
  initials: string;
  style: string;
  profile: string;
  remate: string;
  createdAt: string;
  previewUrl: string;
  storyUrl: string;
}

interface SavedForgesClientProps {
  user: {
    email: string;
    name: string | null;
    activePack: string;
  };
  jobs: SavedForgeJobRecord[];
  designs: SavedLegacyDesign[];
}

const SCHOOL_LABEL: Record<string, string> = {
  TRADICIONAL: "Tradicional",
  MONOGRAMA: "Monograma",
  HERALDICO: "Heráldico",
  GEOMETRICO: "Geométrico",
};

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function SavedForgesClient({ user, jobs, designs }: SavedForgesClientProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/entrar");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const hasSavedItems = jobs.length > 0 || designs.length > 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-forge-border pb-6">
        <div>
          <p className="eyebrow">Archivo personal</p>
          <h1 className="mt-2 font-display text-3xl text-forge-ink">Mis hierros</h1>
          <p className="mt-1 text-sm text-forge-graphite">
            Sesión iniciada como <span className="font-medium text-forge-ink">{user.email}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link href="/forjar" className="btn-primary">
            <Plus className="h-4 w-4" aria-hidden />
            Forjar nuevo hierro
          </Link>
          <button type="button" onClick={handleLogout} disabled={signingOut} className="btn-ghost">
            <LogOut className="h-4 w-4" aria-hidden />
            {signingOut ? "Saliendo..." : "Cerrar sesión"}
          </button>
        </div>
      </div>

      {!hasSavedItems ? (
        <div className="border border-forge-border bg-forge-white p-8 text-center">
          <p className="font-display text-xl text-forge-ink">Todavía no tienes hierros guardados</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-forge-graphite">
            Cada forja que completes con tu sesión abierta quedará archivada aquí para revisar sus láminas y descargar la
            tarjeta Story 9:16 cuando quieras.
          </p>
          <div className="mt-6">
            <Link href="/forjar" className="btn-primary">
              Empezar mi primera forja
            </Link>
          </div>
        </div>
      ) : null}

      {jobs.map((job) => (
        <section key={job.jobId} className="border border-forge-border bg-forge-white p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-forge-border pb-4">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-display text-2xl tracking-[0.06em] text-forge-ink">{job.initials}</span>
              <span className="text-[0.65rem] uppercase tracking-[0.14em] text-forge-leather">
                {SCHOOL_LABEL[job.school] ?? job.school}
              </span>
            </div>
            <span className="font-mono text-xs text-forge-graphite">{formatDate(job.createdAt)}</span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {job.renders.map((render) => (
              <div key={render.renderId} className="flex flex-col border border-forge-border bg-forge-paper p-2">
                <div className="aspect-square w-full overflow-hidden bg-forge-void">
                  <img
                    src={render.previewUrl}
                    alt={`${job.initials} · ${render.archetypeLabel}`}
                    width={360}
                    height={360}
                    loading="lazy"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="mt-2.5 flex-1">
                  <p className="text-[0.6rem] uppercase leading-snug tracking-[0.08em] text-forge-ink">
                    {render.archetypeLabel}
                  </p>
                  <p className="mt-1 font-mono text-[0.6rem] text-forge-graphite">
                    Forjable {render.forgeabilityIndex}
                  </p>
                </div>
                <a
                  href={render.storyUrl}
                  download={`mi-hierro-${job.initials.toLowerCase()}-story.png`}
                  className="mt-3 inline-flex items-center justify-center gap-1.5 border border-forge-border bg-forge-white px-2.5 py-2 text-[0.58rem] uppercase tracking-[0.1em] text-forge-ink transition hover:border-forge-leather"
                >
                  <Download className="h-3 w-3" aria-hidden />
                  Story 9:16
                </a>
              </div>
            ))}
          </div>
        </section>
      ))}

      {designs.length > 0 ? (
        <section className="space-y-4">
          <h2 className="font-display text-xl text-forge-ink">Forjas clásicas guardadas</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {designs.map((design) => (
              <div key={design.id} className="border border-forge-border bg-forge-white p-4">
                <div className="aspect-square w-full overflow-hidden bg-forge-void">
                  <img
                    src={design.previewUrl}
                    alt={`Hierro ${design.initials}`}
                    width={360}
                    height={360}
                    loading="lazy"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div>
                    <p className="font-display text-lg text-forge-ink">{design.initials}</p>
                    <p className="text-xs uppercase tracking-[0.1em] text-forge-graphite">{design.style}</p>
                  </div>
                  <a
                    href={design.storyUrl}
                    download={`mi-hierro-${design.initials.toLowerCase()}-story.png`}
                    className="inline-flex items-center gap-1.5 border border-forge-border px-3 py-2 text-[0.6rem] uppercase tracking-[0.1em] text-forge-ink hover:border-forge-leather"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden />
                    Story
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
