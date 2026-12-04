"use client";

import { useEffect, useRef } from "react";
import { Flame, X } from "lucide-react";
import type { ForgeEventV3 } from "@/types/forgeV3";

const MAX_EMBERS = 24;
const BRONZE = "#C89B63";
const CARBON = "#0C0B0A";

const STAGE_LABEL: Record<ForgeEventV3["type"], string> = {
  compiling: "Compilando el canon taurino",
  forging: "Forjando las cinco láminas",
  auditing: "Auditando forjabilidad",
  retrying: "Reintentando una lámina",
  watermarking: "Sellando la marca de agua",
  completed: "Forja completada",
  failed: "La fragua se ha detenido",
};

function litBars(events: ForgeEventV3[]): number {
  let lit = 0;
  for (const event of events) {
    if (event.type === "forging") lit = Math.max(lit, event.delivered);
    if (event.type === "auditing") lit = Math.max(lit, event.passed);
    if (event.type === "watermarking") lit = Math.max(lit, event.ready);
    if (event.type === "completed") lit = 5;
  }
  return Math.min(5, lit);
}

export function ForgeRitual({
  open,
  events,
  onCancel,
}: {
  open: boolean;
  events: ForgeEventV3[];
  onCancel: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.max(240, canvas.clientWidth);
    const height = Math.max(72, canvas.clientHeight);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    const embers = Array.from({ length: MAX_EMBERS }, (_, index) => ({
      x: (index * 47 + 23) % width,
      y: height - ((index * 29) % height),
      radius: 0.7 + (index % 5) * 0.32,
      speed: 0.16 + (index % 7) * 0.035,
      drift: ((index % 5) - 2) * 0.07,
      alpha: 0.14 + (index % 6) * 0.035,
    }));

    let frame = 0;
    const draw = () => {
      context.clearRect(0, 0, width, height);
      for (const ember of embers) {
        context.globalAlpha = ember.alpha;
        context.fillStyle = BRONZE;
        context.beginPath();
        context.arc(ember.x, ember.y, ember.radius, 0, Math.PI * 2);
        context.fill();
        if (!reduced) {
          ember.y -= ember.speed;
          ember.x += ember.drift;
          if (ember.y < -4) ember.y = height + 4;
          if (ember.x < -4) ember.x = width + 4;
          if (ember.x > width + 4) ember.x = -4;
        }
      }
      context.globalAlpha = 1;
      if (!reduced) frame = window.requestAnimationFrame(draw);
    };
    draw();

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [open]);

  if (!open) return null;

  const last = events.at(-1);
  const lit = litBars(events);
  const stage = last ? STAGE_LABEL[last.type] : "Encendiendo la fragua";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="La Fragua"
      className="fixed inset-0 z-50 flex items-center justify-center px-6"
      style={{ backgroundColor: CARBON, color: "#F2E9DA" }}
    >
      <div className="w-full max-w-md">
        <div className="relative mx-auto h-28 w-28" aria-hidden>
          <div
            className="absolute inset-0 border motion-safe:animate-spin"
            style={{ borderColor: "rgba(200,155,99,0.35)", animationDuration: "18s" }}
          />
          <div
            className="absolute inset-4 rotate-45 border"
            style={{ borderColor: "rgba(200,155,99,0.7)" }}
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <Flame className="h-6 w-6" style={{ color: BRONZE }} />
          </div>
        </div>

        <p
          className="mt-8 text-center text-[0.62rem] uppercase tracking-[0.26em]"
          style={{ color: BRONZE }}
        >
          La Fragua
        </p>
        <p role="status" aria-live="polite" className="mt-3 text-center font-display text-xl leading-snug">
          {stage}
        </p>

        <div className="mt-8 flex items-end justify-center gap-2" aria-hidden>
          {[0, 1, 2, 3, 4].map((index) => (
            <span
              key={index}
              className="relative h-16 w-3 border"
              style={{ borderColor: "#282622" }}
            >
              <span
                className="absolute inset-0 transition-opacity duration-500"
                style={{ backgroundColor: BRONZE, opacity: index < lit ? 1 : 0 }}
              />
            </span>
          ))}
        </div>
        <p className="mt-3 text-center text-[0.6rem] uppercase tracking-[0.18em]" style={{ color: "#8C7D6B" }}>
          {lit} de 5 láminas templadas
        </p>

        <canvas ref={canvasRef} className="mt-6 h-24 w-full" aria-hidden />

        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-11 items-center gap-2 border px-5 text-[0.66rem] uppercase tracking-[0.14em] transition-colors"
            style={{ borderColor: "#282622", color: "#F2E9DA" }}
          >
            <X className="h-3.5 w-3.5" aria-hidden />
            Detener
          </button>
        </div>
      </div>
    </div>
  );
}
