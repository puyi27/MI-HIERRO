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

      <div className="mt-8 grid gap-6 lg:grid-cols-2 lg:items-center">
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
            className="field mt-2 text-center font-display text-3xl tracking-[0.35em] uppercase"
          />
          <p id="v3-initials-hint" className="mt-2 text-xs leading-relaxed text-forge-graphite">
            Solo letras A–Z y Ñ · máximo 3 · sin números, sin símbolos.
          </p>
          <p className="mt-2 flex items-center gap-2 text-[0.62rem] uppercase tracking-[0.14em] text-forge-leather">
            <Lock className="h-3.5 w-3.5" aria-hidden />
            El nombre completo no se envía a Recraft
          </p>
        </div>

        <div className="border border-forge-border bg-forge-white p-1.5">
          <div className="flex aspect-square max-h-[280px] items-center justify-center border border-forge-border bg-forge-void p-8">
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
          <p className="border-t border-forge-border px-4 py-3 text-[0.6rem] uppercase tracking-[0.16em] text-forge-graphite">
            Vista orientativa · el hierro final se forja con Recraft V4
          </p>
        </div>
      </div>

      <div className="mt-8 flex gap-3">
        {[0, 1, 2].map((slot) => (
          <span
            key={slot}
            aria-hidden
            className={`flex h-14 w-12 items-center justify-center border font-display text-xl ${
              letters[slot] ? "border-forge-leather text-forge-ink" : "border-dashed border-forge-border text-forge-graphite/40"
            }`}
          >
            {letters[slot] ?? "·"}
          </span>
        ))}
      </div>
    </div>
  );
}
