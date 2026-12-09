"use client";

import { Lock } from "lucide-react";
import { normalizeInitials, type ForgeV3Draft } from "@/components/forge/v3/useForgeV3";

export function V3StepInitials({
  draft,
  onChange,
}: {
  draft: ForgeV3Draft;
  onChange: (patch: Partial<ForgeV3Draft>) => void;
}) {
  const letters = draft.initials.split("");

  return (
    <div>
      <p className="eyebrow">Paso 02 · Iniciales</p>
      <h1 className="mt-3 font-display text-2xl text-forge-ink sm:text-3xl">De una a tres iniciales, nada más</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-forge-graphite">
        Se leerán de izquierda a derecha, sin espejos ni giros. Todo lo demás lo resuelve la forja.
      </p>

      <div className="mt-6 grid gap-5 lg:mt-8 lg:grid-cols-2 lg:items-center lg:gap-6">
        <div>
          <label htmlFor="v3-initials" className="eyebrow-muted">
            Iniciales del hierro
          </label>
          <input
            id="v3-initials"
            value={draft.initials}
            onChange={(event) => onChange({ initials: normalizeInitials(event.target.value) })}
            inputMode="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={3}
            placeholder="JMR"
            aria-describedby="v3-initials-hint"
            data-testid="v3-initials-input"
            className="field mt-2 min-h-14 text-center font-display text-3xl tracking-[0.35em] uppercase sm:text-4xl"
          />
          <div className="mt-4 flex justify-center gap-2.5 lg:justify-start">
            {[0, 1, 2].map((slot) => (
              <span
                key={slot}
                aria-hidden
                className={`flex h-12 w-11 items-center justify-center border font-display text-lg sm:h-14 sm:w-12 sm:text-xl ${
                  letters[slot] ? "border-forge-leather bg-forge-white text-forge-ink" : "border-dashed border-forge-border text-forge-graphite/40"
                }`}
              >
                {letters[slot] ?? "·"}
              </span>
            ))}
          </div>
          <p id="v3-initials-hint" className="mt-3 text-xs leading-relaxed text-forge-graphite">
            Solo letras A–Z y Ñ · máximo 3 · sin números, sin símbolos.
          </p>
          <p className="mt-2 flex items-center gap-2 text-[0.65rem] uppercase tracking-[0.12em] text-forge-leather">
            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden />
            El nombre completo nunca sale del taller
          </p>
        </div>

        <div className="border border-forge-border bg-forge-white p-1.5">
          <div className="flex h-[180px] w-full items-center justify-center border border-forge-border bg-forge-void p-6 sm:h-[230px] sm:p-8 lg:h-[260px]">
            {letters.length > 0 ? (
              <span
                aria-hidden
                className="font-display text-5xl leading-none tracking-[0.2em] text-forge-paper sm:text-6xl"
              >
                {draft.initials}
              </span>
            ) : (
              <span className="text-xs uppercase tracking-[0.2em] text-forge-graphite">Sin iniciales</span>
            )}
          </div>
          <p className="border-t border-forge-border px-3 py-2.5 text-[0.62rem] uppercase tracking-[0.14em] text-forge-graphite sm:px-4 sm:py-3">
            Vista orientativa · el hierro definitivo se compone a medida en la fragua
          </p>
        </div>
      </div>
    </div>
  );
}
