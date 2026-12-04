"use client";

import Link from "next/link";
import { AlertCircle, ArrowLeft, Bookmark, Check, Download, Loader2, RotateCcw } from "lucide-react";
import type { ArchetypeV3, ForgeProposalV3, RefinementV3 } from "@/types/forgeV3";
import { LegalNotice } from "@/components/layout/LegalNotice";

const ARCHETYPE_EXPLANATION: Record<ArchetypeV3, string> = {
  ARQ_ASTA_COMPARTIDA: "Iniciales soldadas sobre un eje vertical común con remates acampanados.",
  ARQ_MONOGRAMA_ENLAZADO: "Letras entrelazadas de serifa forjada abierta, sin marco.",
  ARQ_CORONA_GANADERA: "Monograma soldado bajo una corona fina de tres puntas con remate de bola.",
  ARQ_ARCO_FORJA: "Letras unidas bajo un arco superior simple o asa herrada.",
  ARQ_SELLO_ANCLA: "Monograma ligero con base de ancla; marco fino solo en escuela heráldica o geométrica.",
};

const REFINE_ACTIONS: Array<{ action: RefinementV3; label: string }> = [
  { action: "THICKER", label: "Más grosor" },
  { action: "THINNER", label: "Menos grosor" },
  { action: "CLEANER", label: "Más limpio" },
  { action: "ADD_CROWN", label: "Añadir corona" },
  { action: "ADD_CROSS", label: "Añadir cruz" },
  { action: "REMOVE_FINIAL", label: "Quitar remate" },
  { action: "VARIATE", label: "Otra variante" },
];

interface V3StepWorldProps {
  proposals: ForgeProposalV3[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  onRefine: (action: RefinementV3) => void;
  refining: RefinementV3 | null;
  refineRemaining: number | null;
  storyUrl: string | null;
  initials: string;
  error: string | null;
  cached: boolean;
  adaptedNote: boolean;
  onRetry: () => void;
  onBack: () => void;
}

export function V3StepWorld({
  proposals,
  selectedIndex,
  onSelect,
  onRefine,
  refining,
  refineRemaining,
  storyUrl,
  initials,
  error,
  cached,
  adaptedNote,
  onRetry,
  onBack,
}: V3StepWorldProps) {
  const selected = proposals[selectedIndex] ?? proposals[0] ?? null;
  const refineDisabled = refining !== null || refineRemaining === 0 || !selected;

  if (!selected) {
    return (
      <div>
        <p className="eyebrow">Paso 04 · Visor</p>
        <h1 className="mt-3 font-display text-2xl text-forge-ink sm:text-3xl">La fragua no ha entregado láminas</h1>
        <div role="alert" className="mt-6 flex gap-3 border border-forge-grana/40 bg-forge-grana/5 p-4 text-sm text-forge-grana">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>{error ?? "No hay propuestas disponibles. Vuelve a intentarlo."}</p>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={onRetry} className="btn-primary" data-testid="v3-retry">
            <RotateCcw className="h-4 w-4" aria-hidden />
            Reintentar la forja
          </button>
          <button type="button" onClick={onBack} className="btn-ghost">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Volver a la escuela
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Paso 04 · Visor</p>
          <h1 className="mt-3 font-display text-2xl text-forge-ink sm:text-3xl">
            {proposals.length === 5
              ? `Cinco hierros para ${initials || "tu casa"}`
              : proposals.length === 1
                ? `Tu hierro para ${initials || "tu casa"}`
                : `${proposals.length} hierros para ${initials || "tu casa"}`}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {cached ? (
            <span className="border border-forge-border px-2.5 py-1 text-[0.58rem] uppercase tracking-[0.14em] text-forge-graphite">
              Recuperada de una forja idéntica
            </span>
          ) : null}
          {adaptedNote ? (
            <span className="border border-forge-leather/40 px-2.5 py-1 text-[0.58rem] uppercase tracking-[0.14em] text-forge-leather">
              Indicación adaptada al canon
            </span>
          ) : null}
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7">
          <div className="border border-forge-border bg-forge-white p-1.5">
            <div className="border border-forge-border">
              <div className="flex items-center justify-between border-b border-forge-border px-4 py-3">
                <div>
                  <p className="font-mono text-[0.62rem] uppercase tracking-[0.18em] text-forge-graphite">
                    Lámina {selected.slot + 1} de 5
                  </p>
                  <p className="mt-0.5 font-display text-lg text-forge-ink">{selected.archetypeLabel}</p>
                </div>
                <p className="text-[0.6rem] uppercase tracking-[0.14em] text-forge-leather">
                  Forjable {selected.forgeabilityIndex}
                </p>
              </div>
              <div className="relative flex aspect-square w-full items-center justify-center bg-forge-void p-4 sm:p-8">
                <img
                  src={selected.previewUrl}
                  alt={`${selected.archetypeLabel} forjado para ${initials}`}
                  width={720}
                  height={720}
                  data-testid="v3-main-preview"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="border-t border-forge-border px-4 py-3">
                <p className="text-xs leading-relaxed text-forge-graphite">
                  {selected.clientReasonEs ?? ARCHETYPE_EXPLANATION[selected.archetype]}
                </p>
              </div>
            </div>
          </div>
          <p className="mt-3 text-[0.6rem] uppercase tracking-[0.16em] text-forge-graphite">
            Vista previa raster 720×720 con marca de agua · sin vector descargable
          </p>
        </div>

        <div className="lg:col-span-5">
          <div className="border border-forge-border bg-forge-white p-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="eyebrow-muted">Ajustar este hierro</p>
              <span className="text-[0.58rem] uppercase tracking-[0.14em] text-forge-graphite">
                {refineRemaining === null ? "1 gratis" : `${refineRemaining} gratis`}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {REFINE_ACTIONS.map((item) => (
                <button
                  key={item.action}
                  type="button"
                  onClick={() => onRefine(item.action)}
                  disabled={refineDisabled}
                  data-testid={`v3-refine-${item.action}`}
                  className={`inline-flex min-h-10 items-center gap-1.5 border px-3 text-[0.62rem] font-semibold uppercase tracking-[0.08em] transition ${
                    refineDisabled
                      ? "cursor-not-allowed border-forge-border text-forge-graphite/50"
                      : "border-forge-border text-forge-ink hover:border-forge-leather"
                  }`}
                >
                  {refining === item.action ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : null}
                  {item.label}
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-forge-graphite">
              {refineRemaining === 0
                ? "Has usado el ajuste gratuito de esta forja. La entrega profesional desbloquea más iteraciones."
                : "Un ajuste gratuito por forja. Se aplica sobre esta lámina y actualiza la vista previa."}
            </p>
          </div>

          <div className="mt-4 border border-forge-border bg-forge-white p-4">
            <p className="eyebrow-muted">Cuota de forjabilidad</p>
            <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div>
                <dt className="text-[0.56rem] uppercase tracking-[0.12em] text-forge-graphite">Lectura</dt>
                <dd className="mt-0.5 font-display text-lg text-forge-ink">{selected.scores.legibility}</dd>
              </div>
              <div>
                <dt className="text-[0.56rem] uppercase tracking-[0.12em] text-forge-graphite">Equilibrio</dt>
                <dd className="mt-0.5 font-display text-lg text-forge-ink">{selected.scores.balance}</dd>
              </div>
              <div>
                <dt className="text-[0.56rem] uppercase tracking-[0.12em] text-forge-graphite">Forjable</dt>
                <dd className="mt-0.5 font-display text-lg text-forge-grana">{selected.scores.forgeability}</dd>
              </div>
            </dl>
          </div>

          <div className="mt-4">
            {storyUrl ? (
              <a
                href={storyUrl}
                download={`mi-hierro-story-${initials || "forja"}.png`}
                data-testid="v3-story-download"
                className="btn-primary w-full"
              >
                <Download className="h-4 w-4" aria-hidden />
                Descargar Story 9:16
              </a>
            ) : null}
            <p className="mt-2 text-center text-[0.6rem] uppercase tracking-[0.14em] text-forge-graphite">
              PNG 1080×1920 con firma y marca de agua
            </p>
            <Link
              href="/mis-hierros"
              className="mt-3 inline-flex w-full items-center justify-center gap-2 border border-forge-border bg-forge-white px-4 py-2.5 text-[0.62rem] uppercase tracking-[0.12em] text-forge-ink transition hover:border-forge-leather"
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden />
              Guardar en Mis hierros
            </Link>
          </div>

          {error ? (
            <div role="alert" className="mt-4 flex gap-3 border border-forge-grana/40 bg-forge-grana/5 p-3 text-xs text-forge-grana">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <p>{error}</p>
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-10 border-t border-forge-border pt-6">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-lg tracking-wide text-forge-ink">Los cinco arquetipos</h2>
          <p className="text-[0.58rem] uppercase tracking-[0.16em] text-forge-graphite">Toca para verlo grande</p>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {proposals.map((proposal, index) => {
            const active = index === selectedIndex;
            return (
              <button
                key={proposal.renderId}
                type="button"
                onClick={() => onSelect(index)}
                aria-pressed={active}
                data-testid={`v3-proposal-${proposal.slot}`}
                className={`group relative border bg-forge-white p-1.5 text-left transition ${
                  active ? "border-forge-leather" : "border-forge-border hover:border-forge-leather/60"
                }`}
              >
                <span className="block aspect-square w-full overflow-hidden bg-forge-void">
                  <img
                    src={proposal.previewUrl}
                    alt={proposal.archetypeLabel}
                    width={360}
                    height={360}
                    loading="lazy"
                    className="h-full w-full object-contain"
                  />
                </span>
                <span className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-[0.58rem] uppercase leading-tight tracking-[0.08em] text-forge-ink">
                    {proposal.archetypeLabel}
                  </span>
                  {active ? <Check className="h-3.5 w-3.5 shrink-0 text-forge-leather" aria-hidden /> : null}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-8 border-t border-forge-border pt-4">
        <p className="text-xs leading-relaxed text-forge-graphite">
          Esta lámina es diseño gráfico. La identificación oficial ganadera (RD 787/2023) y el registro de marca
          (RUCTL, OEPM, EUIPO, OMPI) se tramitan por separado y no están incluidos en la vista previa gratuita.
        </p>
        <LegalNotice variant="full" className="mt-2" />
      </div>
    </div>
  );
}
