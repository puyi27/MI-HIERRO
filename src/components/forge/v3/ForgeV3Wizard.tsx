"use client";

import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import type { ProfileV3 } from "@/types/forgeV3";
import { ForgeRitual } from "@/components/forge/v3/ForgeRitual";
import { V3StepInitials } from "@/components/forge/v3/V3StepInitials";
import { V3StepProfile } from "@/components/forge/v3/V3StepProfile";
import { V3StepStyle } from "@/components/forge/v3/V3StepStyle";
import { V3StepWorld } from "@/components/forge/v3/V3StepWorld";
import { useForgeV3 } from "@/components/forge/v3/useForgeV3";

const V3_STEPS = [
  { roman: "I", label: "Perfil" },
  { roman: "II", label: "Iniciales" },
  { roman: "III", label: "Escuela" },
  { roman: "IV", label: "Visor" },
] as const;

function V3StepIndicator({ current }: { current: number }) {
  return (
    <nav aria-label="Programa de forja V3" className="double-rule-y bg-forge-white px-4 py-3.5">
      <ol className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:justify-center sm:gap-x-8">
        {V3_STEPS.map((item, index) => {
          const step = index + 1;
          const active = step === current;
          const done = step < current;
          return (
            <li key={item.roman} className="flex items-center gap-1.5">
              <span
                className={`font-display text-xs tracking-[0.08em] transition sm:text-sm ${
                  active
                    ? "border-b-2 border-forge-gold pb-0.5 font-bold text-forge-grana"
                    : done
                      ? "text-forge-ink"
                      : "text-forge-graphite/60"
                }`}
              >
                {item.roman}. {item.label}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function ForgeV3Wizard({ initialProfile }: { initialProfile: ProfileV3 }) {
  const forge = useForgeV3({ initialProfile });
  const { draft, status } = forge;

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-24 pt-8 sm:px-8">
      <V3StepIndicator current={draft.step} />

      <motion.div
        key={draft.step}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="mt-10"
      >
        {draft.step === 1 ? <V3StepProfile draft={draft} onChange={forge.update} /> : null}
        {draft.step === 2 ? <V3StepInitials draft={draft} onChange={forge.update} /> : null}
        {draft.step === 3 ? (
          <V3StepStyle
            draft={draft}
            onChange={forge.update}
            onForge={() => void forge.forge()}
            forging={status === "forging"}
            error={forge.error}
            initialsValid={forge.initialsValid}
            reference={forge.reference}
            onReferenceChange={forge.setReferenceImage}
          />
        ) : null}
        {draft.step === 4 ? (
          <V3StepWorld
            proposals={forge.proposals}
            selectedIndex={forge.selectedIndex}
            onSelect={forge.setSelectedIndex}
            onRefine={(action) => void forge.refine(action)}
            refining={forge.refining}
            refineRemaining={forge.refineRemaining}
            storyUrl={forge.storyUrl}
            initials={draft.initials}
            error={forge.error}
            cached={forge.cached}
            adaptedNote={forge.adaptedNote}
            onRetry={() => void forge.forge()}
            onBack={() => forge.goToStep(3)}
          />
        ) : null}
      </motion.div>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-forge-border pt-6">
        <div>
          {draft.step > 1 ? (
            <button
              type="button"
              onClick={() => forge.goToStep(draft.step - 1)}
              disabled={status === "forging"}
              className="btn-ghost"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Atrás
            </button>
          ) : (
            <button
              type="button"
              onClick={forge.reset}
              className="inline-flex items-center gap-2 text-[0.68rem] uppercase tracking-[0.12em] text-forge-graphite transition hover:text-forge-ink"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              Nuevo diseño
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          {draft.step === 1 ? (
            <button type="button" onClick={() => forge.goToStep(2)} className="btn-primary" data-testid="v3-next-1">
              Continuar
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          ) : null}

          {draft.step === 2 ? (
            <button
              type="button"
              onClick={() => forge.goToStep(3)}
              disabled={!forge.initialsValid}
              className="btn-primary"
              data-testid="v3-next-2"
            >
              Elegir escuela
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          ) : null}

          {draft.step === 4 ? (
            <button type="button" onClick={forge.reset} className="btn-ghost">
              <RotateCcw className="h-4 w-4" aria-hidden />
              Forjar otro hierro
            </button>
          ) : null}
        </div>
      </div>

      <ForgeRitual open={status === "forging"} events={forge.events} onCancel={forge.cancel} />
    </div>
  );
}
