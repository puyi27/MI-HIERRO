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
    <nav aria-label="Programa de forja V3" className="double-rule-y bg-forge-white px-2.5 py-2.5 sm:px-4 sm:py-3.5">
      <ol className="grid grid-cols-4 gap-1 text-center sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-x-8 sm:gap-y-2">
        {V3_STEPS.map((item, index) => {
          const step = index + 1;
          const active = step === current;
          const done = step < current;
          return (
            <li key={item.roman} className="flex min-w-0 items-center justify-center">
              <span
                className={`block truncate font-display text-[0.68rem] tracking-[0.04em] transition sm:text-sm sm:tracking-[0.08em] ${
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
    <div
      className={`mx-auto w-full max-w-6xl px-4 pt-4 sm:px-8 sm:pt-8 ${
        draft.step < 4 ? "pb-28 sm:pb-24" : "pb-12 sm:pb-16"
      }`}
    >
      <V3StepIndicator current={draft.step} />

      <motion.div
        key={draft.step}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="mt-6 sm:mt-10"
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
            forgeSessionId={forge.jobId}
            initials={draft.initials}
            profile={draft.profile}
            useCase={draft.useCase}
            error={forge.error}
            cached={forge.cached}
            adaptedNote={forge.adaptedNote}
            onRetry={() => void forge.forge({ fresh: true })}
            onForgeFresh={() => void forge.forge({ fresh: true })}
            onBack={() => forge.goToStep(3)}
          />
        ) : null}
      </motion.div>

      <div
        className={
          draft.step < 4
            ? "fixed inset-x-0 bottom-0 z-30 border-t border-forge-border bg-forge-paper/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:static lg:mt-12 lg:bg-transparent lg:px-0 lg:py-0 lg:pt-6 lg:backdrop-blur-none"
            : "mt-10 border-t border-forge-border pt-6"
        }
      >
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3">
          <div>
            {draft.step > 1 ? (
              <button
                type="button"
                onClick={() => forge.goToStep(draft.step - 1)}
                disabled={status === "forging"}
                className="btn-ghost min-h-11 px-3.5 py-2.5 text-xs sm:px-5 sm:py-3"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                Atrás
              </button>
            ) : (
              <button
                type="button"
                onClick={forge.reset}
                className="inline-flex min-h-11 items-center gap-2 px-1 text-[0.68rem] uppercase tracking-[0.12em] text-forge-graphite transition hover:text-forge-ink"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                Nuevo diseño
              </button>
            )}
          </div>

          <div className="flex flex-1 justify-end gap-2.5 sm:flex-initial">
            {draft.step === 1 ? (
              <button
                type="button"
                onClick={() => forge.goToStep(2)}
                className="btn-primary min-h-11 flex-1 px-4 py-2.5 text-xs sm:flex-initial sm:px-6 sm:py-3"
                data-testid="v3-next-1"
              >
                Continuar
                <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            ) : null}

            {draft.step === 2 ? (
              <button
                type="button"
                onClick={() => forge.goToStep(3)}
                disabled={!forge.initialsValid}
                className="btn-primary min-h-11 flex-1 px-4 py-2.5 text-xs sm:flex-initial sm:px-6 sm:py-3"
                data-testid="v3-next-2"
              >
                Elegir escuela
                <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            ) : null}

            {draft.step === 4 ? (
              <button
                type="button"
                onClick={forge.reset}
                className="btn-ghost min-h-11 flex-1 px-4 py-2.5 text-xs sm:flex-initial sm:px-5 sm:py-3"
              >
                <RotateCcw className="h-4 w-4" aria-hidden />
                Forjar otro hierro
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <ForgeRitual open={status === "forging"} events={forge.events} onCancel={forge.cancel} />
    </div>
  );
}
