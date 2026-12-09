"use client";

import { Crown, Home, Lock, Shield, User } from "lucide-react";
import { V3_PROFILES, V3_PROFILE_META, type ProfileV3, type UseCaseV3 } from "@/types/forgeV3";
import { LegalNotice } from "@/components/layout/LegalNotice";
import type { ForgeV3Draft } from "@/components/forge/v3/useForgeV3";

const PROFILE_ICONS: Record<ProfileV3, typeof Crown> = {
  GANADERIA_BRAVA: Shield,
  YEGUADA_PRE: Crown,
  NOVILLERO: User,
  PARTICULAR: Home,
};

const PROFILE_DEFAULT_USE_CASE: Record<ProfileV3, UseCaseV3> = {
  GANADERIA_BRAVA: "FORJA_FISICA",
  YEGUADA_PRE: "MARROQUINERIA",
  NOVILLERO: "BORDADO_CAPOTE",
  PARTICULAR: "JOYERIA_SELLO",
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
      <p className="eyebrow">Paso 01 · Perfil de la casa</p>
      <h1 className="mt-2.5 font-display text-2xl text-forge-ink sm:mt-3 sm:text-3xl">¿Qué hierro vamos a forjar?</h1>
      <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-forge-graphite sm:mt-3">
        Elige la tradición de tu casa para calibrar los remates y pasa directo a tus iniciales.
      </p>

      <fieldset className="mt-6 sm:mt-8">
        <legend className="sr-only">Perfil de la casa</legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
          {V3_PROFILES.map((profile, index) => {
            const Icon = PROFILE_ICONS[profile];
            const meta = V3_PROFILE_META[profile];
            const selected = draft.profile === profile;
            return (
              <button
                key={profile}
                type="button"
                onClick={() => onChange({ profile, useCase: PROFILE_DEFAULT_USE_CASE[profile] })}
                aria-pressed={selected}
                data-selected={selected}
                data-testid={`v3-profile-${profile}`}
                className={`group relative flex min-w-0 items-start gap-3.5 border p-4 text-left transition sm:flex-col sm:gap-0 sm:p-5 ${
                  selected
                    ? "border-forge-leather bg-forge-white ring-1 ring-forge-leather/30"
                    : "border-forge-border bg-forge-white/80 hover:border-forge-leather/60 hover:bg-forge-white"
                }`}
              >
                <span className="flex shrink-0 items-center justify-between sm:w-full">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center border transition ${
                      selected
                        ? "border-forge-leather bg-[#151311] text-[#C89B63]"
                        : "border-forge-border bg-forge-paper text-forge-graphite group-hover:border-forge-leather/50"
                    }`}
                  >
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden />
                  </span>
                  <span className="hidden items-center gap-2 sm:flex">
                    <span className="numeral text-xs">{String(index + 1).padStart(2, "0")}</span>
                    <span
                      className={`h-2.5 w-2.5 rounded-full border ${
                        selected ? "border-forge-leather bg-forge-leather" : "border-forge-border"
                      }`}
                      aria-hidden
                    />
                  </span>
                </span>
                <span className="min-w-0 flex-1 sm:mt-4 sm:w-full">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-display text-base tracking-wide text-forge-ink sm:text-lg">
                      {meta.label}
                    </span>
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full border sm:hidden ${
                        selected ? "border-forge-leather bg-forge-leather" : "border-forge-border"
                      }`}
                      aria-hidden
                    />
                  </span>
                  <span className="mt-1 block text-xs leading-relaxed text-forge-graphite sm:mt-1.5">
                    {meta.emphasis}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-6 border-t border-forge-border/80 pt-4 sm:mt-8">
        <p className="flex items-center gap-2 text-[0.68rem] uppercase tracking-[0.12em] text-forge-leather">
          <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden />
          Privacidad garantizada · solo trabajamos con 1 a 3 iniciales
        </p>
        <LegalNotice variant="full" className="mt-2" />
      </div>
    </div>
  );
}
