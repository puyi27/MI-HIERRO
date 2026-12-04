"use client";

import { Crown, Home, MapPin, Shield, User } from "lucide-react";
import {
  V3_PROFILES,
  V3_PROFILE_META,
  V3_USE_CASES,
  V3_USE_CASE_META,
  type ProfileV3,
} from "@/types/forgeV3";
import { Chip } from "@/components/ui/Chip";
import { LegalNotice } from "@/components/layout/LegalNotice";
import type { ForgeV3Draft } from "@/components/forge/v3/useForgeV3";

const PROFILE_ICONS: Record<ProfileV3, typeof Crown> = {
  GANADERIA_BRAVA: Shield,
  YEGUADA_PRE: Crown,
  NOVILLERO: User,
  PARTICULAR: Home,
};

export function V3StepProfile({
  draft,
  onChange,
}: {
  draft: ForgeV3Draft;
  onChange: (patch: Partial<ForgeV3Draft>) => void;
}) {
  return (
    <div>
      <p className="eyebrow">Paso 01 · Perfil y destino</p>
      <h1 className="mt-3 font-display text-2xl text-forge-ink sm:text-3xl">¿Qué hierro vamos a forjar?</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-forge-graphite">
        Dos decisiones y pasamos a las iniciales. El maestro recibe solo geometría de forja, nunca tus datos personales.
      </p>

      <fieldset className="mt-8">
        <legend className="eyebrow-muted">Perfil de la casa</legend>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {V3_PROFILES.map((profile) => {
            const Icon = PROFILE_ICONS[profile];
            const meta = V3_PROFILE_META[profile];
            const selected = draft.profile === profile;
            return (
              <button
                key={profile}
                type="button"
                onClick={() => onChange({ profile })}
                aria-pressed={selected}
                data-selected={selected}
                data-testid={`v3-profile-${profile}`}
                className="card-select relative overflow-hidden p-5 text-left"
              >
                <span className="flex items-center justify-between">
                  <Icon className={`h-5 w-5 ${selected ? "text-forge-leather" : "text-forge-graphite"}`} aria-hidden />
                  <span
                    className={`h-2 w-2 rounded-full border ${selected ? "border-forge-leather bg-forge-leather" : "border-forge-border"}`}
                    aria-hidden
                  />
                </span>
                <span className="mt-4 block font-display text-lg tracking-wide text-forge-ink">{meta.label}</span>
                <span className="mt-2 block text-xs leading-relaxed text-forge-graphite">{meta.emphasis}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="mt-8">
        <legend className="eyebrow-muted">Destino principal</legend>
        <div className="mt-4 flex flex-wrap gap-2">
          {V3_USE_CASES.map((useCase) => (
            <Chip
              key={useCase}
              label={V3_USE_CASE_META[useCase].label}
              selected={draft.useCase === useCase}
              onSelect={() => onChange({ useCase })}
            />
          ))}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-forge-graphite">
          El destino ajusta el margen de forjabilidad: una cancela exige más aire entre trazos que un bordado.
        </p>
      </fieldset>

      <div className="mt-8 flex items-start gap-3 border border-forge-border bg-forge-stone p-4 text-xs leading-relaxed text-forge-graphite">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forge-leather" aria-hidden />
        <p>
          El taller no pide nombres completos: solo verás iniciales. Nada de lo que escribes se usa para identificar
          personas.
        </p>
      </div>

      <LegalNotice variant="full" className="mt-6" />
    </div>
  );
}
