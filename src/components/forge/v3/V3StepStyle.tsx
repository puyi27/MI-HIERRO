"use client";

import { useState, type ChangeEvent } from "react";
import Image from "next/image";
import { AlertCircle, ChevronDown, Hammer, ImagePlus, Loader2 } from "lucide-react";
import {
  V3_ARCHITECTURES,
  V3_SCHOOLS,
  V3_SCHOOL_META,
  V3_STROKE_CHARACTERS,
  type ArchitectureV3,
  type FinialChoiceV3,
  type StrokeCharacterV3,
} from "@/types/forgeV3";
import { Chip } from "@/components/ui/Chip";
import { StyleGlyph } from "@/components/forge/StyleGlyph";
import { ArchitectureGlyph } from "@/components/forge/v3/ArchitectureGlyph";
import {
  compressReferenceImage,
  type ForgeV3Draft,
  type V3ReferenceImage,
} from "@/components/forge/v3/useForgeV3";

const NOTE_LIMIT = 140;

const ARCHITECTURE_LABEL: Record<ArchitectureV3, string> = {
  MAESTRO_AUTO: "Maestro",
  INICIAL_PROTAGONISTA: "Inicial protagonista",
  LIGADURA_ENLAZADA: "Ligadura enlazada",
  HERRADURA_ARO: "Herradura y aro",
  SELLO_UN_TRAZO: "Sello de un trazo",
};

const FINIAL_LABEL: Record<FinialChoiceV3, string> = {
  AUTO: "Auto",
  NONE: "Sin remate",
  CORONA: "Corona",
  CRUZ: "Cruz",
  ESPUELA: "Espuela",
  ANCLA: "Media luna",
};

const VISIBLE_FINIAL_CHOICES: readonly FinialChoiceV3[] = ["AUTO", "NONE", "CORONA", "CRUZ", "ANCLA"];

const STROKE_LABEL: Record<StrokeCharacterV3, string> = {
  FINO: "Fino",
  EQUILIBRADO: "Equilibrado",
  ROBUSTO: "Robusto",
};

const V3_SCHOOL_TO_V1_GLYPH = {
  TRADICIONAL: "tradicional",
  MONOGRAMA: "monograma",
  HERALDICO: "heraldico",
  GEOMETRICO: "geometrico",
} as const;

interface V3StepStyleProps {
  draft: ForgeV3Draft;
  onChange: (patch: Partial<ForgeV3Draft>) => void;
  onForge: () => void;
  forging: boolean;
  error: string | null;
  initialsValid: boolean;
  reference: V3ReferenceImage | null;
  onReferenceChange: (image: V3ReferenceImage | null) => void;
}

export function V3StepStyle({
  draft,
  onChange,
  onForge,
  forging,
  error,
  initialsValid,
  reference,
  onReferenceChange,
}: V3StepStyleProps) {
  const remaining = NOTE_LIMIT - draft.blacksmithNote.length;
  const [referenceBusy, setReferenceBusy] = useState(false);
  const [referenceError, setReferenceError] = useState<string | null>(null);

  const attachReference = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setReferenceBusy(true);
    setReferenceError(null);
    try {
      onReferenceChange(await compressReferenceImage(file));
    } catch (failure) {
      setReferenceError(failure instanceof Error ? failure.message : "No hemos podido preparar la referencia.");
    } finally {
      setReferenceBusy(false);
    }
  };

  return (
    <div>
      <p className="eyebrow">Paso 03 · Escuela y ajuste</p>
      <h1 className="mt-3 font-display text-2xl text-forge-ink sm:text-3xl">La hechura del hierro</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-forge-graphite">
        Cuatro escuelas. El ajuste fino del maestro queda plegado para no romper el ritmo del formulario.
      </p>

      <div className="mt-6 grid gap-2.5 sm:mt-8 sm:grid-cols-2 sm:gap-3">
        {V3_SCHOOLS.map((school, index) => {
          const selected = draft.school === school;
          return (
            <button
              key={school}
              type="button"
              onClick={() => onChange({ school })}
              aria-pressed={selected}
              data-selected={selected}
              data-testid={`v3-school-${school}`}
              className="card-select flex min-w-0 items-center gap-3.5 p-3.5 text-left sm:gap-4 sm:p-4"
            >
              <span className={`shrink-0 transition-opacity ${selected ? "opacity-100" : "opacity-55"}`}>
                <StyleGlyph style={V3_SCHOOL_TO_V1_GLYPH[school]} className="h-10 w-10 sm:h-12 sm:w-12" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2.5">
                  <span className="numeral text-xs">{String(index + 1).padStart(2, "0")}</span>
                  <span className="font-display text-base tracking-wide text-forge-ink">
                    {V3_SCHOOL_META[school].label}
                  </span>
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-forge-graphite">
                  {school === "TRADICIONAL"
                    ? "Trazo forjado sobrio, lectura a distancia y remates soldados."
                    : school === "MONOGRAMA"
                      ? "Iniciales enlazadas en una sola pieza, aire en los contrafuertes."
                      : school === "HERALDICO"
                        ? "Marco heráldico de línea fina y peso sin ornamentos."
                        : "Geometría estricta, ángulos limpios y contraformas abiertas."}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <details className="group mt-5 border border-forge-border bg-forge-white sm:mt-6" data-testid="v3-master-adjust">
        <summary className="flex min-h-12 cursor-pointer list-none flex-col justify-center gap-1 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-4">
          <div className="flex items-center justify-between gap-2 sm:justify-start">
            <span className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-forge-ink">
              Ajuste del Maestro
            </span>
            <ChevronDown className="h-4 w-4 text-forge-graphite transition-transform group-open:rotate-180 sm:hidden" aria-hidden />
          </div>
          <span className="flex items-center gap-2 text-[0.62rem] uppercase tracking-[0.1em] text-forge-graphite">
            <span className="truncate">
              {ARCHITECTURE_LABEL[draft.architecture]} · {FINIAL_LABEL[draft.finial]} · {STROKE_LABEL[draft.strokeCharacter]}
            </span>
            <ChevronDown className="hidden h-4 w-4 shrink-0 transition-transform group-open:rotate-180 sm:block" aria-hidden />
          </span>
        </summary>

        <div className="border-t border-forge-border px-4 py-5">
          <p className="eyebrow-muted">Arquitectura</p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {V3_ARCHITECTURES.map((architecture) => {
              const selected = draft.architecture === architecture;
              return (
                <button
                  key={architecture}
                  type="button"
                  onClick={() => onChange({ architecture })}
                  aria-pressed={selected}
                  data-selected={selected}
                  data-testid={`v3-architecture-${architecture}`}
                  className="card-select flex flex-col items-center gap-2 px-2 py-3 text-center"
                >
                  <ArchitectureGlyph
                    architecture={architecture}
                    className={`h-9 w-9 ${selected ? "text-forge-leather" : "text-forge-graphite"}`}
                  />
                  <span className="text-[0.6rem] uppercase leading-tight tracking-[0.08em] text-forge-ink">
                    {ARCHITECTURE_LABEL[architecture]}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="eyebrow-muted mt-6">Remate taurino</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {VISIBLE_FINIAL_CHOICES.map((finial) => (
              <span key={finial} data-testid={`v3-finial-${finial}`}>
                <Chip
                  label={FINIAL_LABEL[finial]}
                  selected={draft.finial === finial}
                  onSelect={() => onChange({ finial })}
                />
              </span>
            ))}
          </div>

          <p className="eyebrow-muted mt-6">Carácter del trazo</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {V3_STROKE_CHARACTERS.map((stroke) => (
              <span key={stroke} data-testid={`v3-stroke-${stroke}`}>
                <Chip
                  label={STROKE_LABEL[stroke]}
                  selected={draft.strokeCharacter === stroke}
                  onSelect={() => onChange({ strokeCharacter: stroke })}
                />
              </span>
            ))}
          </div>

          <div className="mt-6">
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="v3-note" className="eyebrow-muted">
                Indicaciones al maestro herrero
              </label>
              <span
                className={`text-[0.58rem] uppercase tracking-[0.14em] ${remaining <= 20 ? "text-forge-grana" : "text-forge-graphite"}`}
              >
                {draft.blacksmithNote.length}/{NOTE_LIMIT}
              </span>
            </div>
            <textarea
              id="v3-note"
              value={draft.blacksmithNote}
              onChange={(event) => onChange({ blacksmithNote: event.target.value.slice(0, NOTE_LIMIT) })}
              maxLength={NOTE_LIMIT}
              rows={3}
              placeholder="Ej.: remate de cruz, lectura amplia desde la carretera, sin adornos."
              data-testid="v3-note-input"
              className="mt-2 w-full resize-none border border-forge-border bg-forge-white px-3 py-2.5 text-xs leading-relaxed text-forge-ink outline-none transition focus:border-forge-leather"
            />
            <p className="mt-1.5 text-xs leading-relaxed text-forge-graphite">
              Si pides figuras o animales, el taller los interpreta en trazo forjable.
            </p>
          </div>
        </div>
      </details>

      <div className="mt-4 border border-forge-border bg-forge-white px-3.5 py-4 sm:px-4" data-testid="v3-reference">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="eyebrow-muted">Referencia opcional</p>
            <p className="mt-1 text-xs leading-relaxed text-forge-graphite">
              Sube una foto o boceto propio para guiar el estilo y las proporciones.
            </p>
          </div>
          <label
            htmlFor="v3-reference-input"
            className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 border border-forge-border px-3 py-2 text-[0.65rem] font-medium uppercase tracking-[0.1em] text-forge-ink transition hover:border-forge-leather sm:w-auto"
          >
            {referenceBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
            ) : (
              <ImagePlus className="h-3.5 w-3.5" aria-hidden />
            )}
            {reference ? "Cambiar referencia" : "Adjuntar referencia"}
          </label>
          <input
            id="v3-reference-input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(event) => void attachReference(event)}
            data-testid="v3-reference-input"
          />
        </div>

        {reference ? (
          <div className="mt-3 flex items-center gap-3">
            <Image
              src={reference.previewUrl}
              alt="Referencia adjunta"
              width={56}
              height={56}
              unoptimized
              className="h-14 w-14 border border-forge-border object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-forge-ink">{reference.name}</p>
              <button
                type="button"
                onClick={() => onReferenceChange(null)}
                className="mt-1 text-[0.6rem] uppercase tracking-[0.12em] text-forge-grana underline-offset-4 hover:underline"
              >
                Quitar referencia
              </button>
            </div>
          </div>
        ) : null}

        {referenceError ? (
          <p role="alert" className="mt-3 text-xs leading-relaxed text-forge-grana">
            {referenceError}
          </p>
        ) : null}

        <p className="mt-3 text-[0.62rem] leading-relaxed text-forge-graphite">
          Referencia orientativa (trazo, proporciones o boceto propio). Nunca calcamos hierros registrados ni sus letras.
        </p>
      </div>

      <div className="mt-6">
        <button
          type="button"
          onClick={onForge}
          disabled={forging || !initialsValid}
          data-testid="v3-forge-button"
          className="btn-primary w-full"
        >
          {forging ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Hammer className="h-4 w-4" aria-hidden />}
          {forging ? "La fragua está trabajando" : "Forjar cinco propuestas"}
        </button>
        <p className="mt-2.5 text-xs leading-relaxed text-forge-graphite">
          Cinco arquetipos, auditoría de forjabilidad y vista previa 720×720 con marca de agua. Sin tarjeta.
        </p>
      </div>

      {error ? (
        <div role="alert" className="mt-5 flex gap-3 border border-forge-grana/40 bg-forge-grana/5 p-4 text-sm text-forge-grana">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>{error}</p>
        </div>
      ) : null}
    </div>
  );
}
