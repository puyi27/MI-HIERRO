"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  forgeEventSchema,
  type ArchitectureV3,
  type FinialChoiceV3,
  type ForgeEventV3,
  type ForgeProposalV3,
  type ForgeSessionRequest,
  type ProfileV3,
  type RefinementV3,
  type SchoolV3,
  type StrokeCharacterV3,
  type UseCaseV3,
} from "@/types/forgeV3";

export type ForgeV3Status = "idle" | "forging" | "done" | "error";

export const REFERENCE_MAX_SIDE = 1024;
export const REFERENCE_JPEG_QUALITY = 0.8;
export const REFERENCE_MAX_BYTES = 1_500_000;
const REFERENCE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export interface V3ReferenceImage {
  mimeType: "image/jpeg";
  dataBase64: string;
  previewUrl: string;
  name: string;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      resolve(result.slice(result.indexOf(",") + 1));
    };
    reader.onerror = () => reject(new Error("No hemos podido leer esa imagen. Prueba con otra."));
    reader.readAsDataURL(blob);
  });
}

export async function compressReferenceImage(file: File): Promise<V3ReferenceImage> {
  if (!REFERENCE_MIME_TYPES.includes(file.type as (typeof REFERENCE_MIME_TYPES)[number])) {
    throw new Error("Formato no admitido: adjunta una imagen JPEG, PNG o WebP.");
  }
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("No hemos podido leer esa imagen. Prueba con otra.");
  });
  const scale = Math.min(1, REFERENCE_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("Tu navegador no ha podido preparar la referencia.");
  }
  context.fillStyle = "#FFFFFF";
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", REFERENCE_JPEG_QUALITY));
  if (!blob) throw new Error("Tu navegador no ha podido preparar la referencia.");
  if (blob.size > REFERENCE_MAX_BYTES) {
    throw new Error("La referencia sigue siendo demasiado pesada. Prueba con otra foto.");
  }
  return {
    mimeType: "image/jpeg",
    dataBase64: await blobToBase64(blob),
    previewUrl: URL.createObjectURL(blob),
    name: file.name,
  };
}

export interface ForgeV3Draft {
  step: number;
  profile: ProfileV3;
  useCase: UseCaseV3;
  initials: string;
  school: SchoolV3;
  architecture: ArchitectureV3;
  finial: FinialChoiceV3;
  strokeCharacter: StrokeCharacterV3;
  blacksmithNote: string;
}

const INITIALS_PATTERN = /^[A-ZÑ]{1,3}$/;
const NOTE_LIMIT = 140;
const POLL_INTERVAL_MS = 1500;
const POLL_DEADLINE_MS = 90_000;

const CONTROL_KEYS: Array<keyof ForgeV3Draft> = [
  "profile",
  "useCase",
  "initials",
  "school",
  "architecture",
  "finial",
  "strokeCharacter",
];

export function createV3Draft(profile: ProfileV3): ForgeV3Draft {
  return {
    step: 1,
    profile,
    useCase: "FORJA_FISICA",
    initials: "",
    school: "TRADICIONAL",
    architecture: "MAESTRO_AUTO",
    finial: "AUTO",
    strokeCharacter: "EQUILIBRADO",
    blacksmithNote: "",
  };
}

export function normalizeInitials(value: string): string {
  return value
    .toUpperCase()
    .replace(/[^A-ZÑ]/g, "")
    .slice(0, 3);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function readEventStream(response: Response, onEvent: (event: ForgeEventV3) => void): Promise<void> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("respuesta sin stream");
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      buffer += decoder.decode();
    } else {
      buffer += decoder.decode(value, { stream: true });
    }
    let boundary = buffer.indexOf("\n\n");
    while (boundary !== -1) {
      const block = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      const dataLine = block.split("\n").find((line) => line.startsWith("data: "));
      if (dataLine) {
        try {
          const parsed = forgeEventSchema.safeParse(JSON.parse(dataLine.slice(6)));
          if (parsed.success) onEvent(parsed.data);
        } catch {
          boundary = buffer.indexOf("\n\n");
          continue;
        }
      }
      boundary = buffer.indexOf("\n\n");
    }
    if (done) break;
  }
}

export function useForgeV3({ initialProfile }: { initialProfile: ProfileV3 }) {
  const [draft, setDraft] = useState<ForgeV3Draft>(() => createV3Draft(initialProfile));
  const [status, setStatus] = useState<ForgeV3Status>("idle");
  const [events, setEvents] = useState<ForgeEventV3[]>([]);
  const [proposals, setProposals] = useState<ForgeProposalV3[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [jobId, setJobId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [adaptedNote, setAdaptedNote] = useState(false);
  const [cached, setCached] = useState(false);
  const [refining, setRefining] = useState<RefinementV3 | null>(null);
  const [refineRemaining, setRefineRemaining] = useState<number | null>(null);
  const [reference, setReference] = useState<V3ReferenceImage | null>(null);
  const referenceRef = useRef<V3ReferenceImage | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const selectedProposal = proposals[selectedIndex] ?? null;
  const initialsValid = INITIALS_PATTERN.test(draft.initials);
  const storyUrl = selectedProposal ? `/api/forge/story/${selectedProposal.renderId}` : null;

  const clearRun = useCallback(() => {
    setEvents([]);
    setProposals([]);
    setSelectedIndex(0);
    setJobId(null);
    setError(null);
    setAdaptedNote(false);
    setCached(false);
    setRefineRemaining(null);
  }, []);

  const update = useCallback(
    (patch: Partial<ForgeV3Draft>) => {
      setDraft((previous) => ({ ...previous, ...patch }));
      setError(null);
      if (Object.keys(patch).some((key) => CONTROL_KEYS.includes(key as keyof ForgeV3Draft))) {
        abortRef.current?.abort();
        abortRef.current = null;
        setStatus("idle");
        clearRun();
      }
    },
    [clearRun],
  );

  const setReferenceImage = useCallback(
    (next: V3ReferenceImage | null) => {
      if (referenceRef.current?.previewUrl && referenceRef.current.previewUrl !== next?.previewUrl) {
        URL.revokeObjectURL(referenceRef.current.previewUrl);
      }
      referenceRef.current = next;
      setReference(next);
      setStatus("idle");
      clearRun();
    },
    [clearRun],
  );

  const goToStep = useCallback((step: number) => {
    setDraft((previous) => ({ ...previous, step: Math.min(4, Math.max(1, step)) }));
  }, []);

  const applyCompleted = useCallback(
    (event: Extract<ForgeEventV3, { type: "completed" }>) => {
      setProposals(event.proposals);
      setSelectedIndex(0);
      setAdaptedNote(event.adaptedNote);
      setCached(event.cached);
      setStatus("done");
      if (event.adaptedNote) {
        toast.info("Hemos traducido tu indicación a geometría de forja.", {
          description: "El maestro solo recibe trazos, remates y proporciones.",
        });
      }
    },
    [],
  );

  const forge = useCallback(async (options?: { fresh?: boolean }) => {
    const initials = normalizeInitials(draft.initials);
    if (!INITIALS_PATTERN.test(initials)) {
      setStatus("error");
      setError("Escribe de 1 a 3 iniciales en mayúsculas antes de forjar.");
      return;
    }

    const payload: ForgeSessionRequest & {
      referenceImage?: { mimeType: "image/jpeg"; dataBase64: string };
    } = {
      initials,
      profile: draft.profile,
      useCase: draft.useCase,
      school: draft.school,
      architecture: draft.architecture,
      finial: draft.finial,
      strokeCharacter: draft.strokeCharacter,
      blacksmithNote: draft.blacksmithNote.slice(0, NOTE_LIMIT),
      ...(options?.fresh ? { fresh: true } : {}),
    };
    if (reference) {
      payload.referenceImage = { mimeType: reference.mimeType, dataBase64: reference.dataBase64 };
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    clearRun();
    setDraft((previous) => ({ ...previous, step: 4, initials }));
    setStatus("forging");

    const run = { jobId: null as string | null, finished: false };

    const applyEvent = (event: ForgeEventV3) => {
      run.jobId = event.jobId;
      setJobId(event.jobId);
      setEvents((previous) => [...previous, event]);
      if (event.type === "completed") {
        run.finished = true;
        applyCompleted(event);
      }
      if (event.type === "failed") {
        run.finished = true;
        setStatus("error");
        setError(event.message);
      }
    };

    try {
      const response = await fetch("/api/forge/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        const message =
          data?.error ??
          (response.status === 503
            ? "La fragua está en pausa de mantenimiento. Vuelve en unas horas."
            : "No se pudo abrir la forja. Inténtalo de nuevo.");
        setStatus("error");
        setError(message);
        toast.error(message);
        return;
      }

      await readEventStream(response, applyEvent);
    } catch {
      if (controller.signal.aborted) return;
      if (!run.jobId) {
        setStatus("error");
        setError("Se ha cortado la conexión con la fragua. Inténtalo de nuevo.");
        return;
      }
    }

    if (controller.signal.aborted || run.finished || !run.jobId) {
      if (!run.finished && !controller.signal.aborted && !run.jobId) {
        setStatus("error");
        setError("La fragua no ha respondido. Inténtalo de nuevo.");
      }
      return;
    }

    const activeJobId = run.jobId;
    const deadline = Date.now() + POLL_DEADLINE_MS;

    while (Date.now() < deadline && !controller.signal.aborted) {
      await sleep(POLL_INTERVAL_MS);
      if (controller.signal.aborted) return;
      try {
        const response = await fetch(`/api/forge/sessions/${activeJobId}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (response.status === 404) break;
        if (!response.ok) continue;
        const snapshot = (await response.json()) as {
          status?: string;
          events?: ForgeEventV3[];
          proposals?: ForgeProposalV3[];
          adaptedNote?: boolean;
        };
        if (Array.isArray(snapshot.events)) setEvents(snapshot.events);

        if (snapshot.status === "COMPLETED" && snapshot.proposals && snapshot.proposals.length > 0) {
          setProposals(snapshot.proposals);
          setSelectedIndex(0);
          setAdaptedNote(Boolean(snapshot.adaptedNote));
          const completed = snapshot.events?.find((event) => event.type === "completed");
          if (completed && completed.type === "completed") {
            setCached(completed.cached);
            if (completed.adaptedNote) {
              toast.info("Hemos traducido tu indicación a geometría de forja.");
            }
          }
          setStatus("done");
          return;
        }

        const failed = snapshot.events?.find((event) => event.type === "failed");
        if (snapshot.status === "FAILED") {
          setStatus("error");
          setError(
            failed && failed.type === "failed"
              ? failed.message
              : "La fragua no ha podido completar esta sesión. Vuelve a intentarlo.",
          );
          return;
        }
      } catch {
        if (controller.signal.aborted) return;
      }
    }

    if (controller.signal.aborted) return;
    setStatus("error");
    setError("La fragua ha tardado demasiado en responder. Vuelve a intentarlo.");
  }, [draft, reference, clearRun, applyCompleted]);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStatus("error");
    setError("Has detenido la forja. Puedes volver a intentarlo sin gastar cupo.");
  }, []);

  const refine = useCallback(
    async (action: RefinementV3) => {
      const current = proposals[selectedIndex];
      if (!jobId || !current || refining) return;
      setRefining(action);
      setError(null);
      try {
        const response = await fetch("/api/forge/refine", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jobId, renderId: current.renderId, action }),
        });
        const data = (await response.json().catch(() => null)) as {
          error?: string;
          renderId?: string;
          previewUrl?: string;
          remaining?: number;
        } | null;

        if (!response.ok) {
          const message = data?.error ?? "No se pudo ajustar el hierro.";
          if (response.status === 429) setRefineRemaining(0);
          setError(message);
          toast.error(message);
          return;
        }

        if (!data?.renderId || !data.previewUrl) {
          setError("La fragua devolvió un ajuste no válido.");
          return;
        }

        const nextRenderId = data.renderId;
        const nextPreviewUrl = data.previewUrl;
        setProposals((previous) =>
          previous.map((proposal) =>
            proposal.renderId === current.renderId
              ? { ...proposal, renderId: nextRenderId, previewUrl: nextPreviewUrl }
              : proposal,
          ),
        );
        setRefineRemaining(typeof data.remaining === "number" ? data.remaining : 0);
        toast.success("Hierro ajustado. Vista previa actualizada.");
      } catch {
        setError("No hay conexión con la fragua.");
        toast.error("No hay conexión con la fragua.");
      } finally {
        setRefining(null);
      }
    },
    [jobId, proposals, selectedIndex, refining],
  );

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setReferenceImage(null);
    setDraft(createV3Draft(initialProfile));
    setStatus("idle");
    clearRun();
  }, [initialProfile, clearRun, setReferenceImage]);

  const refineActionsUsedUp = refineRemaining === 0;

  return useMemo(
    () => ({
      draft,
      status,
      events,
      proposals,
      selectedIndex,
      selectedProposal,
      jobId,
      error,
      adaptedNote,
      cached,
      refining,
      refineRemaining,
      refineActionsUsedUp,
      initialsValid,
      storyUrl,
      reference,
      update,
      goToStep,
      setSelectedIndex,
      setReferenceImage,
      forge,
      cancel,
      refine,
      reset,
    }),
    [
      draft,
      status,
      events,
      proposals,
      selectedIndex,
      selectedProposal,
      jobId,
      error,
      adaptedNote,
      cached,
      refining,
      refineRemaining,
      refineActionsUsedUp,
      initialsValid,
      storyUrl,
      reference,
      update,
      goToStep,
      setReferenceImage,
      forge,
      cancel,
      refine,
      reset,
    ],
  );
}

export type ForgeV3Controller = ReturnType<typeof useForgeV3>;
