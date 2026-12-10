"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Check,
  ChevronDown,
  Download,
  Flame,
  Loader2,
  LockKeyhole,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Snowflake,
} from "lucide-react";
import {
  formatEurPrice,
  listCommercialSkus,
  type CommercialSku,
} from "@/lib/stripe/catalog";
import { archetypeLabelFor, isSingleLetter } from "@/lib/ai/taurineCanon";
import type { ArchetypeV3, ForgeProposalV3, ProfileV3, RefinementV3, UseCaseV3 } from "@/types/forgeV3";
import { LegalNotice } from "@/components/layout/LegalNotice";
import { MaterialShowcaseCanvas } from "@/components/forge/v3/MaterialShowcaseCanvas";
import {
  ALMOHADILLA_COLORS,
  ALMOHADILLA_COLOR_IDS,
  ALMOHADILLA_THREADS,
  ALMOHADILLA_THREAD_IDS,
  CAPOTE_THREADS,
  CAPOTE_THREAD_IDS,
  DEFAULT_SHOWCASE_CONFIG,
  FORJA_STATES,
  MATERIAL_SCENES,
  POLO_COLORS,
  POLO_COLOR_IDS,
  POLO_THREADS,
  POLO_THREAD_IDS,
  PROFILE_SHOWCASE_HEADING,
  SELLO_METAL_IDS,
  SUDADERO_THREADS,
  SUDADERO_THREAD_IDS,
  buildStoryMaterialUrl,
  defaultMaterialForProfile,
  showcaseModesForProfile,
  type MaterialShowcaseConfig,
} from "@/lib/forge/materialScenes";

const ARCHETYPE_EXPLANATION: Record<ArchetypeV3, string> = {
  ARQ_ASTA_COMPARTIDA: "Iniciales soldadas sobre un eje vertical común con remates acampanados.",
  ARQ_MONOGRAMA_ENLAZADO: "Letras entrelazadas de serifa forjada abierta, sin marco.",
  ARQ_CORONA_GANADERA: "Monograma soldado bajo una corona fina de tres puntas con remate de bola.",
  ARQ_ARCO_FORJA: "Letras unidas bajo un arco superior simple o asa herrada.",
  ARQ_SELLO_ANCLA: "Monograma ligero con base de ancla; marco fino solo en escuela heráldica o geométrica.",
};

const SINGLE_ARCHETYPE_EXPLANATION: Record<ArchetypeV3, string> = {
  ARQ_ASTA_COMPARTIDA: "Inicial exenta monumental de pletina forjada, limpia y equilibrada.",
  ARQ_MONOGRAMA_ENLAZADO: "Inicial enmarcada dentro de un sello abierto minimalista con respiro interior.",
  ARQ_CORONA_GANADERA: "Inicial única rematada con corona ganadera abierta o cruz de forja robusta.",
  ARQ_ARCO_FORJA: "Inicial única centrada con aire limpio dentro de una herradura omega abierta.",
  ARQ_SELLO_ANCLA: "Inicial única asentada limpia sobre base horizontal de yunque o estribo estilizado.",
};

function displayProposalLabel(proposal: ForgeProposalV3, initials: string): string {
  if (!isSingleLetter(initials)) return proposal.archetypeLabel;
  if (
    !proposal.archetypeLabel ||
    /\b(?:asta compartida|enlazad[oa]?|ligadura|iniciales|monograma)\b/i.test(proposal.archetypeLabel)
  ) {
    return archetypeLabelFor(proposal.archetype, "AUTO", initials);
  }
  return proposal.archetypeLabel;
}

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
  forgeSessionId?: string | null;
  initials: string;
  profile?: ProfileV3;
  useCase?: UseCaseV3;
  error: string | null;
  cached: boolean;
  adaptedNote: boolean;
  onRetry: () => void;
  onForgeFresh?: () => void;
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
  forgeSessionId = null,
  initials,
  profile = "GANADERIA_BRAVA",
  useCase = "FORJA_FISICA",
  error,
  cached,
  adaptedNote,
  onRetry,
  onForgeFresh,
  onBack,
}: V3StepWorldProps) {
  const selected = proposals[selectedIndex] ?? proposals[0] ?? null;
  const refineDisabled = refining !== null || refineRemaining === 0 || !selected;
  const [showcaseConfig, setShowcaseConfig] = useState<MaterialShowcaseConfig>(() => ({
    ...DEFAULT_SHOWCASE_CONFIG,
    mode: defaultMaterialForProfile(profile, useCase),
  }));
  const [showAllMaterials, setShowAllMaterials] = useState(false);

  useEffect(() => {
    setShowcaseConfig((prev) => ({
      ...prev,
      mode: defaultMaterialForProfile(profile, useCase),
    }));
    setShowAllMaterials(false);
  }, [profile, useCase]);
  const [selectedSku, setSelectedSku] = useState<CommercialSku>("PACK_TALLER");
  const [checkoutEmail, setCheckoutEmail] = useState("");
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const skus = listCommercialSkus();
  const activeSkuSpec = skus.find((item) => item.sku === selectedSku) ?? skus[1] ?? skus[0];
  const activeScene = MATERIAL_SCENES[showcaseConfig.mode];
  const visibleModes = showcaseModesForProfile(profile, showAllMaterials);
  const resolvedStoryUrl = storyUrl ? buildStoryMaterialUrl(storyUrl, showcaseConfig) : null;

  const handleCheckout = async () => {
    if (!selected || !forgeSessionId || checkoutBusy) return;
    setCheckoutBusy(true);
    setCheckoutError(null);
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          forgeSessionId,
          renderId: selected.renderId,
          sku: selectedSku,
          ...(checkoutEmail.trim() ? { email: checkoutEmail.trim() } : {}),
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { url?: string; downloadUrl?: string; error?: string }
        | null;
      if (!response.ok) {
        setCheckoutError(payload?.error ?? "No se pudo iniciar la pasarela de pago.");
        return;
      }
      const target = payload?.url ?? payload?.downloadUrl;
      if (!target) {
        setCheckoutError("Stripe no devolvió enlace de pago. Inténtalo de nuevo.");
        return;
      }
      window.location.assign(target);
    } catch {
      setCheckoutError("No se pudo conectar con la pasarela de pago. Revisa tu conexión.");
    } finally {
      setCheckoutBusy(false);
    }
  };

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
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="eyebrow">Paso 04 · Visor</p>
          <h1 className="mt-1.5 font-display text-xl text-forge-ink sm:mt-2 sm:text-3xl">
            {proposals.length === 5
              ? `Cinco hierros para ${initials || "tu casa"}`
              : proposals.length === 1
                ? `Tu hierro para ${initials || "tu casa"}`
                : `${proposals.length} hierros para ${initials || "tu casa"}`}
          </h1>
        </div>
        {cached || adaptedNote ? (
          <div className="flex flex-wrap gap-1.5">
            {cached ? (
              <span className="border border-forge-border px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.12em] text-forge-graphite">
                Forja recuperada
              </span>
            ) : null}
            {adaptedNote ? (
              <span className="border border-forge-leather/40 px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.12em] text-forge-leather">
                Nota adaptada al canon
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:mt-6 sm:gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
        <div className="order-1 min-w-0 space-y-3 lg:col-span-7">
          <div className="border border-forge-border bg-forge-white p-1.5">
            <div className="border border-forge-border">
              <div className="flex items-center justify-between gap-2 border-b border-forge-border px-3 py-2.5 sm:px-4 sm:py-3">
                <div className="min-w-0">
                  <p className="font-mono text-[0.62rem] uppercase tracking-[0.14em] text-forge-graphite">
                    Propuesta {selectedIndex + 1} de {proposals.length}
                  </p>
                  <p className="mt-0.5 truncate font-display text-sm text-forge-ink sm:text-lg">
                    {displayProposalLabel(selected, initials)}
                  </p>
                </div>
                <span className="shrink-0 border border-forge-leather/30 bg-forge-paper px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.1em] text-forge-leather">
                  Forjable {selected.forgeabilityIndex}
                </span>
              </div>

              <MaterialShowcaseCanvas
                previewUrl={selected.previewUrl}
                alt={`${displayProposalLabel(selected, initials)} forjado para ${initials}`}
                config={showcaseConfig}
              />

              <div className="border-t border-forge-border px-3 py-2.5 sm:px-4 sm:py-3">
                <p className="text-xs leading-relaxed text-forge-graphite">
                  {selected.clientReasonEs ??
                    (isSingleLetter(initials)
                      ? SINGLE_ARCHETYPE_EXPLANATION[selected.archetype]
                      : ARCHETYPE_EXPLANATION[selected.archetype])}
                </p>
              </div>
            </div>
          </div>

          <p className="text-[0.62rem] uppercase tracking-[0.12em] text-forge-graphite">
            Vista previa 720×720 con marca de agua · sin vector descargable
          </p>
        </div>

        <div className="order-2 min-w-0 lg:order-4 lg:col-span-12 lg:border-t lg:border-forge-border lg:pt-6">
          <div className="mb-2 flex items-baseline justify-between gap-2 sm:mb-3">
            <h2 className="font-display text-sm tracking-wide text-forge-ink sm:text-lg">
              {proposals.length === 5 ? "Elige tu hierro" : `${proposals.length} arquetipos forjados`}
            </h2>
            <p className="text-[0.62rem] uppercase tracking-[0.12em] text-forge-graphite">
              Toca para cambiar
            </p>
          </div>
          <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5 lg:gap-3">
            {proposals.map((proposal, index) => {
              const active = index === selectedIndex;
              return (
                <button
                  key={proposal.renderId}
                  type="button"
                  onClick={() => onSelect(index)}
                  aria-pressed={active}
                  data-testid={`v3-proposal-${proposal.slot}`}
                  className={`group relative flex min-w-0 flex-col border bg-forge-white p-1 text-left transition sm:p-1.5 ${
                    active
                      ? "border-forge-leather ring-1 ring-forge-leather/50"
                      : "border-forge-border hover:border-forge-leather/60"
                  }`}
                >
                  <span className="relative block aspect-square w-full overflow-hidden bg-forge-void">
                    <img
                      src={proposal.previewUrl}
                      alt={displayProposalLabel(proposal, initials)}
                      width={360}
                      height={360}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                    {active ? (
                      <span className="absolute right-1 top-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-forge-leather text-white lg:hidden">
                        <Check className="h-2.5 w-2.5" aria-hidden />
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-1.5 hidden items-center justify-between gap-1.5 sm:flex">
                    <span className="line-clamp-2 text-[0.62rem] uppercase leading-tight tracking-[0.06em] text-forge-ink">
                      {displayProposalLabel(proposal, initials)}
                    </span>
                    {active ? <Check className="h-3.5 w-3.5 shrink-0 text-forge-leather" aria-hidden /> : null}
                  </span>
                  <span className="mt-1 block text-center font-mono text-[0.6rem] uppercase tracking-[0.08em] text-forge-graphite sm:hidden">
                    {index + 1}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="order-3 min-w-0 lg:order-2 lg:col-span-5">
          <div className="border border-forge-border bg-forge-white p-3.5 sm:p-4" data-testid="v3-material-selector">
            <div className="flex items-baseline justify-between gap-2">
              <p className="eyebrow-muted">{PROFILE_SHOWCASE_HEADING[profile]}</p>
              <span className="text-[0.62rem] font-medium text-forge-graphite">{activeScene.label}</span>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              {visibleModes.map((mode) => {
                const spec = MATERIAL_SCENES[mode];
                const active = showcaseConfig.mode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setShowcaseConfig((prev) => ({ ...prev, mode }))}
                    aria-pressed={active}
                    data-testid={`v3-material-${mode}`}
                    className={`inline-flex min-h-10 items-center justify-center border px-1.5 py-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.06em] transition sm:text-[0.64rem] ${
                      active
                        ? "border-forge-leather bg-[#151311] text-[#F2E9DA]"
                        : "border-forge-border bg-forge-paper/50 text-forge-ink hover:border-forge-leather/70"
                    }`}
                  >
                    {spec.shortLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowAllMaterials((prev) => !prev)}
              data-testid="v3-material-toggle-all"
              className="mt-2 flex w-full items-center justify-center border border-dashed border-forge-border py-1.5 text-[0.6rem] font-medium uppercase tracking-[0.08em] text-forge-graphite transition hover:border-forge-leather hover:text-forge-ink"
            >
              {showAllMaterials ? "Mostrar solo recomendados (6)" : "Ver los 10 soportes"}
            </button>

            {showcaseConfig.mode === "almohadilla" ? (
              <div className="mt-3 space-y-2.5 border-t border-forge-border/60 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[0.64rem] uppercase tracking-[0.08em] text-forge-graphite">
                    Tela · <strong className="text-forge-ink">{ALMOHADILLA_COLORS[showcaseConfig.almohadillaColor].label}</strong>
                  </span>
                  <div className="flex items-center gap-1.5">
                    {ALMOHADILLA_COLOR_IDS.map((colorId) => {
                      const cushion = ALMOHADILLA_COLORS[colorId];
                      const active = showcaseConfig.almohadillaColor === colorId;
                      return (
                        <button
                          key={colorId}
                          type="button"
                          onClick={() => setShowcaseConfig((prev) => ({ ...prev, almohadillaColor: colorId }))}
                          aria-label={`Almohadilla ${cushion.label}`}
                          aria-pressed={active}
                          data-testid={`v3-cushion-${colorId}`}
                          className={`h-7 w-7 rounded-full border transition ${
                            active ? "scale-110 border-forge-ink ring-2 ring-forge-leather ring-offset-1" : "border-black/25 hover:scale-105"
                          }`}
                          style={{ backgroundColor: cushion.hex }}
                        />
                      );
                    })}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[0.64rem] uppercase tracking-[0.08em] text-forge-graphite">
                    Hilo · <strong className="text-forge-ink">{ALMOHADILLA_THREADS[showcaseConfig.almohadillaThread].label}</strong>
                  </span>
                  <div className="flex items-center gap-1.5">
                    {ALMOHADILLA_THREAD_IDS.map((threadId) => {
                      const thread = ALMOHADILLA_THREADS[threadId];
                      const active = showcaseConfig.almohadillaThread === threadId;
                      return (
                        <button
                          key={threadId}
                          type="button"
                          onClick={() => setShowcaseConfig((prev) => ({ ...prev, almohadillaThread: threadId }))}
                          aria-label={`Hilo ${thread.label}`}
                          aria-pressed={active}
                          data-testid={`v3-cushion-thread-${threadId}`}
                          className={`h-7 w-7 rounded-full border transition ${
                            active ? "scale-110 border-forge-ink ring-2 ring-forge-leather ring-offset-1" : "border-black/25 hover:scale-105"
                          }`}
                          style={{ backgroundColor: thread.baseHex }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}

            {showcaseConfig.mode === "polo" ? (
              <div className="mt-3 space-y-2.5 border-t border-forge-border/60 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[0.64rem] uppercase tracking-[0.08em] text-forge-graphite">
                    Piqué · <strong className="text-forge-ink">{POLO_COLORS[showcaseConfig.poloColor].label}</strong>
                  </span>
                  <div className="flex items-center gap-1.5">
                    {POLO_COLOR_IDS.map((colorId) => {
                      const polo = POLO_COLORS[colorId];
                      const active = showcaseConfig.poloColor === colorId;
                      return (
                        <button
                          key={colorId}
                          type="button"
                          onClick={() => setShowcaseConfig((prev) => ({ ...prev, poloColor: colorId }))}
                          aria-label={`Polo ${polo.label}`}
                          aria-pressed={active}
                          data-testid={`v3-polo-${colorId}`}
                          className={`h-7 w-7 rounded-full border transition ${
                            active ? "scale-110 border-forge-ink ring-2 ring-forge-leather ring-offset-1" : "border-black/25 hover:scale-105"
                          }`}
                          style={{ backgroundColor: polo.hex }}
                        />
                      );
                    })}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[0.64rem] uppercase tracking-[0.08em] text-forge-graphite">
                    Hilo · <strong className="text-forge-ink">{POLO_THREADS[showcaseConfig.poloThread].label}</strong>
                  </span>
                  <div className="flex items-center gap-1.5">
                    {POLO_THREAD_IDS.map((threadId) => {
                      const thread = POLO_THREADS[threadId];
                      const active = showcaseConfig.poloThread === threadId;
                      return (
                        <button
                          key={threadId}
                          type="button"
                          onClick={() => setShowcaseConfig((prev) => ({ ...prev, poloThread: threadId }))}
                          aria-label={`Hilo ${thread.label}`}
                          aria-pressed={active}
                          data-testid={`v3-polo-thread-${threadId}`}
                          className={`h-7 w-7 rounded-full border transition ${
                            active ? "scale-110 border-forge-ink ring-2 ring-forge-leather ring-offset-1" : "border-black/25 hover:scale-105"
                          }`}
                          style={{ backgroundColor: thread.baseHex }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}

            {showcaseConfig.mode === "forja" ? (
              <div className="mt-3 grid grid-cols-2 gap-1.5 border-t border-forge-border/60 pt-3">
                {FORJA_STATES.map((state) => {
                  const active = showcaseConfig.forjaState === state;
                  const label = state === "fria" ? "Fragua fría" : "Al rojo vivo";
                  return (
                    <button
                      key={state}
                      type="button"
                      onClick={() => setShowcaseConfig((prev) => ({ ...prev, forjaState: state }))}
                      aria-pressed={active}
                      data-testid={`v3-forja-${state}`}
                      className={`inline-flex min-h-10 items-center justify-center gap-1.5 border px-2.5 py-1.5 text-[0.64rem] font-medium uppercase tracking-[0.06em] transition ${
                        active
                          ? state === "brasa"
                            ? "border-[#FF7A18] bg-[#2D1405] text-[#FFB84D]"
                            : "border-forge-leather bg-forge-ink text-forge-white"
                          : "border-forge-border bg-forge-white text-forge-graphite hover:border-forge-leather/60"
                      }`}
                    >
                      {state === "brasa" ? <Flame className="h-3.5 w-3.5" aria-hidden /> : <Snowflake className="h-3.5 w-3.5" aria-hidden />}
                      {label}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {showcaseConfig.mode === "capote" ? (
              <div className="mt-3 space-y-2.5 border-t border-forge-border/60 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[0.64rem] uppercase tracking-[0.08em] text-forge-graphite">
                    Hilo · <strong className="text-forge-ink">{CAPOTE_THREADS[showcaseConfig.capoteThread].label}</strong>
                  </span>
                  <div className="flex items-center gap-1.5">
                    {CAPOTE_THREAD_IDS.map((threadId) => {
                      const thread = CAPOTE_THREADS[threadId];
                      const active = showcaseConfig.capoteThread === threadId;
                      return (
                        <button
                          key={threadId}
                          type="button"
                          onClick={() => setShowcaseConfig((prev) => ({ ...prev, capoteThread: threadId }))}
                          aria-label={`Hilo ${thread.label}`}
                          aria-pressed={active}
                          data-testid={`v3-thread-${threadId}`}
                          className={`h-7 w-7 rounded-full border transition ${
                            active ? "scale-110 border-forge-ink ring-2 ring-forge-leather ring-offset-1" : "border-black/25 hover:scale-105"
                          }`}
                          style={{ backgroundColor: thread.baseHex }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}

            {showcaseConfig.mode === "sudadero" ? (
              <div className="mt-3 space-y-2.5 border-t border-forge-border/60 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[0.64rem] uppercase tracking-[0.08em] text-forge-graphite">
                    Hilo · <strong className="text-forge-ink">{SUDADERO_THREADS[showcaseConfig.sudaderoThread].label}</strong>
                  </span>
                  <div className="flex items-center gap-1.5">
                    {SUDADERO_THREAD_IDS.map((threadId) => {
                      const thread = SUDADERO_THREADS[threadId];
                      const active = showcaseConfig.sudaderoThread === threadId;
                      return (
                        <button
                          key={threadId}
                          type="button"
                          onClick={() => setShowcaseConfig((prev) => ({ ...prev, sudaderoThread: threadId }))}
                          aria-label={`Hilo ${thread.label}`}
                          aria-pressed={active}
                          data-testid={`v3-sudadero-thread-${threadId}`}
                          className={`h-7 w-7 rounded-full border transition ${
                            active ? "scale-110 border-forge-ink ring-2 ring-forge-leather ring-offset-1" : "border-black/25 hover:scale-105"
                          }`}
                          style={{ backgroundColor: thread.baseHex }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}

            {showcaseConfig.mode === "sello" ? (
              <div className="mt-3 grid grid-cols-2 gap-1.5 border-t border-forge-border/60 pt-3">
                {SELLO_METAL_IDS.map((metal) => {
                  const active = showcaseConfig.selloMetal === metal;
                  const label = metal === "oro" ? "Oro envejecido" : "Plata oxidada";
                  return (
                    <button
                      key={metal}
                      type="button"
                      onClick={() => setShowcaseConfig((prev) => ({ ...prev, selloMetal: metal }))}
                      aria-pressed={active}
                      data-testid={`v3-sello-${metal}`}
                      className={`inline-flex min-h-10 items-center justify-center border px-2.5 py-1.5 text-[0.64rem] font-medium uppercase tracking-[0.06em] transition ${
                        active ? "border-forge-leather bg-forge-ink text-forge-white" : "border-forge-border bg-forge-white text-forge-graphite"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          <div className="mt-3 space-y-2.5 sm:mt-4">
            {resolvedStoryUrl ? (
              <a
                href={resolvedStoryUrl}
                download={`mi-hierro-story-${initials || "forja"}.png`}
                data-testid="v3-story-download"
                className="btn-primary min-h-12 w-full"
              >
                <Download className="h-4 w-4" aria-hidden />
                Descargar Story 9:16 ({activeScene.shortLabel})
              </a>
            ) : null}

            <div className={onForgeFresh ? "grid grid-cols-2 gap-2" : ""}>
              <Link
                href="/mis-hierros"
                className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 border border-forge-border bg-forge-white px-3 py-2 text-[0.64rem] font-medium uppercase tracking-[0.08em] text-forge-ink transition hover:border-forge-leather"
              >
                <Bookmark className="h-3.5 w-3.5 shrink-0" aria-hidden />
                Mis hierros
              </Link>
              {onForgeFresh ? (
                <button
                  type="button"
                  onClick={onForgeFresh}
                  data-testid="v3-forge-fresh"
                  className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 border border-forge-border bg-forge-white px-3 py-2 text-[0.64rem] font-medium uppercase tracking-[0.08em] text-forge-graphite transition hover:border-forge-leather hover:text-forge-ink"
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  Otras 5 ideas
                </button>
              ) : null}
            </div>
          </div>

          <div className="mt-3 border border-forge-border bg-forge-white p-3.5 sm:mt-4 sm:p-4">
            <p className="eyebrow-muted">Cuota de forjabilidad</p>
            <dl className="mt-2.5 grid grid-cols-3 gap-2 text-center">
              <div>
                <dt className="text-[0.62rem] uppercase tracking-[0.1em] text-forge-graphite">Lectura</dt>
                <dd className="mt-0.5 font-display text-lg text-forge-ink">{selected.scores.legibility}</dd>
              </div>
              <div>
                <dt className="text-[0.62rem] uppercase tracking-[0.1em] text-forge-graphite">Equilibrio</dt>
                <dd className="mt-0.5 font-display text-lg text-forge-ink">{selected.scores.balance}</dd>
              </div>
              <div>
                <dt className="text-[0.62rem] uppercase tracking-[0.1em] text-forge-graphite">Forjable</dt>
                <dd className="mt-0.5 font-display text-lg text-forge-grana">{selected.scores.forgeability}</dd>
              </div>
            </dl>
          </div>

          <details className="group mt-3 border border-forge-border bg-forge-white sm:mt-4" open>
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-3 sm:px-4">
              <span className="inline-flex items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-forge-ink">
                <SlidersHorizontal className="h-3.5 w-3.5 text-forge-leather" aria-hidden />
                Ajustar este hierro
              </span>
              <span className="inline-flex items-center gap-1.5 text-[0.62rem] uppercase tracking-[0.12em] text-forge-graphite">
                {refineRemaining === null ? "1 gratis" : `${refineRemaining} gratis`}
                <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden />
              </span>
            </summary>
            <div className="border-t border-forge-border px-3.5 pb-3.5 pt-3 sm:px-4 sm:pb-4">
              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                {REFINE_ACTIONS.map((item) => (
                  <button
                    key={item.action}
                    type="button"
                    onClick={() => onRefine(item.action)}
                    disabled={refineDisabled}
                    data-testid={`v3-refine-${item.action}`}
                    className={`inline-flex min-h-10 items-center justify-center gap-1.5 border px-2.5 text-[0.64rem] font-semibold uppercase tracking-[0.06em] transition sm:px-3 sm:tracking-[0.08em] ${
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
              <p className="mt-2.5 text-xs leading-relaxed text-forge-graphite">
                {refineRemaining === 0
                  ? "Has usado el ajuste gratuito de esta forja. La entrega profesional desbloquea más iteraciones."
                  : "Un ajuste gratuito por forja. Se aplica sobre esta lámina y actualiza la vista previa."}
              </p>
            </div>
          </details>

          {process.env.NEXT_PUBLIC_ENABLE_CHECKOUT === "1" ? (
            <section
              aria-labelledby="v3-unlock-heading"
              data-testid="v3-checkout-panel"
              className="mt-3 border border-forge-border bg-forge-white p-3.5 sm:mt-4 sm:p-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p id="v3-unlock-heading" className="eyebrow-muted">
                  Desbloquear archivos de taller
                </p>
                <span className="inline-flex items-center gap-1 text-[0.6rem] uppercase tracking-[0.08em] text-forge-leather">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  Tarjeta o Bizum
                </span>
              </div>

              <div className="mt-3 space-y-2">
                {skus.map((item) => {
                  const active = selectedSku === item.sku;
                  return (
                    <button
                      key={item.sku}
                      type="button"
                      onClick={() => setSelectedSku(item.sku)}
                      aria-pressed={active}
                      data-testid={`v3-sku-${item.sku}`}
                      className={`w-full border p-3 text-left transition ${
                        active
                          ? "border-forge-leather bg-[#F9F4EB] ring-1 ring-forge-leather/40"
                          : "border-forge-border bg-forge-white hover:border-forge-leather/60"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-display text-sm tracking-wide text-forge-ink">{item.name}</span>
                            {item.featured ? (
                              <span className="border border-forge-leather/40 bg-forge-leather/10 px-1.5 py-0.5 text-[0.55rem] font-semibold uppercase tracking-[0.08em] text-forge-leather">
                                Recomendado
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-0.5 text-xs leading-relaxed text-forge-graphite">{item.tagline}</p>
                        </div>
                        <span className="shrink-0 font-display text-base font-semibold text-forge-ink">
                          {formatEurPrice(item.amountCents)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {activeSkuSpec ? (
                <ul className="mt-3 space-y-1 border-t border-forge-border/70 pt-2.5 text-xs leading-relaxed text-forge-graphite">
                  {activeSkuSpec.deliverables.map((line) => (
                    <li key={line} className="flex items-start gap-1.5">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forge-leather" aria-hidden />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              ) : null}

              <div className="mt-3 space-y-2.5">
                <div>
                  <label htmlFor="v3-checkout-email" className="block text-[0.62rem] uppercase tracking-[0.1em] text-forge-graphite">
                    Correo para copia de descarga (opcional)
                  </label>
                  <input
                    id="v3-checkout-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={checkoutEmail}
                    onChange={(event) => setCheckoutEmail(event.target.value)}
                    placeholder="tu@correo.es"
                    data-testid="v3-checkout-email"
                    className="mt-1 w-full border border-forge-border bg-forge-white px-3 py-2 text-xs text-forge-ink outline-none transition focus:border-forge-leather"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => void handleCheckout()}
                  disabled={!forgeSessionId || !selected || checkoutBusy}
                  data-testid="v3-checkout-submit"
                  className="btn-primary min-h-12 w-full"
                >
                  {checkoutBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <LockKeyhole className="h-4 w-4" aria-hidden />
                  )}
                  {checkoutBusy
                    ? "Abriendo Stripe Checkout..."
                    : `Desbloquear ${activeSkuSpec?.shortName ?? "Pack"} · ${formatEurPrice(activeSkuSpec?.amountCents ?? 2400)}`}
                </button>

                <p className="text-center text-[0.6rem] uppercase tracking-[0.08em] text-forge-graphite">
                  Pago seguro con Tarjeta o Bizum · Stripe Checkout
                </p>

                {checkoutError ? (
                  <div role="alert" className="flex gap-2 border border-forge-grana/40 bg-forge-grana/5 p-2.5 text-xs text-forge-grana">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                    <p>{checkoutError}</p>
                  </div>
                ) : null}
              </div>
            </section>
          ) : null}

          {error ? (
            <div role="alert" className="mt-3 flex gap-3 border border-forge-grana/40 bg-forge-grana/5 p-3 text-xs text-forge-grana">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <p>{error}</p>
            </div>
          ) : null}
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
