import { Prisma, PrismaClient, type ForgeJobStatus } from "@prisma/client";
import { archetypeLabelFor } from "@/lib/ai/taurineCanon";
import { isServerlessRuntime } from "@/lib/runtime";
import type { ArchetypeV3, FinialChoiceV3 } from "@/types/forgeV3";

export const KILL_SWITCH_KEY = "forge.kill_switch";
export const RECRAFT_IMAGE_COST_EUR = 0.0225;
export const GEMINI_VISION_BATCH_COST_EUR = 0.0006;
export const RECRAFT_REFINE_COST_EUR = 0.0225;

const globalForPrisma = globalThis as unknown as {
  forgeV3Prisma?: PrismaClient;
  miHierroV3History?: Map<string, StoredForgeHistoryJob>;
  miHierroV3MaskHistory?: Map<string, string>;
};

interface StoredForgeRender {
  slot: number;
  archetype: string;
  rasterKey: string;
  rasterMaskBase64: string;
  forgeabilityIndex: number;
  clientReasonEs?: string;
}

interface StoredForgeHistoryJob {
  jobId: string;
  userId: string | null;
  initials: string;
  profile: string;
  useCase: string;
  school: string;
  architecture: string;
  finial: string;
  strokeCharacter: string;
  status: string;
  createdAt: string;
  renders: StoredForgeRender[];
}

const memoryHistory = globalForPrisma.miHierroV3History ?? new Map<string, StoredForgeHistoryJob>();
globalForPrisma.miHierroV3History = memoryHistory;

const memoryMaskHistory = globalForPrisma.miHierroV3MaskHistory ?? new Map<string, string>();
globalForPrisma.miHierroV3MaskHistory = memoryMaskHistory;

function databaseReady(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

function prismaClient(): PrismaClient | null {
  if (!databaseReady()) return null;
  if (!globalForPrisma.forgeV3Prisma) {
    globalForPrisma.forgeV3Prisma = new PrismaClient();
  }
  return globalForPrisma.forgeV3Prisma;
}

export function estimateSessionCostEur(input: { images: number; audited: number }): number {
  const raw = input.images * RECRAFT_IMAGE_COST_EUR + (input.audited > 0 ? GEMINI_VISION_BATCH_COST_EUR : 0);
  return Math.round(raw * 100000) / 100000;
}

export function estimateRefineCostEur(): number {
  return RECRAFT_REFINE_COST_EUR;
}

export async function isForgeKillSwitchActive(): Promise<boolean> {
  if (process.env.FORGE_KILL_SWITCH === "1") return true;
  const prisma = prismaClient();
  if (!prisma) return false;
  try {
    const row = await prisma.systemSwitch.findUnique({ where: { key: KILL_SWITCH_KEY } });
    return row?.value.trim() === "1";
  } catch {
    return false;
  }
}

export interface ForgeRenderPersistInput {
  slot: number;
  archetype: string;
  rasterKey: string;
  rasterMaskBase64: string;
  forgeabilityIndex: number;
  clientReasonEs?: string;
  qualityGate?: unknown;
}

export interface ForgeJobRecordInput {
  jobId: string;
  userId?: string | null;
  initials: string;
  profile: string;
  useCase: string;
  school: string;
  architecture: string;
  finial: string;
  strokeCharacter: string;
  blacksmithNote: string;
  status: string;
  archetypes: string[];
  costEur: number;
  retries: number;
  error?: string | null;
  renders?: ForgeRenderPersistInput[];
}

export interface SavedForgeRenderRecord {
  renderId: string;
  slot: number;
  archetype: string;
  archetypeLabel: string;
  previewUrl: string;
  storyUrl: string;
  forgeabilityIndex: number;
  clientReasonEs?: string;
}

export interface SavedForgeJobRecord {
  jobId: string;
  initials: string;
  profile: string;
  useCase: string;
  school: string;
  architecture: string;
  finial: string;
  createdAt: string;
  renders: SavedForgeRenderRecord[];
}

export async function recordForgeJob(input: ForgeJobRecordInput): Promise<void> {
  const prisma = prismaClient();
  if (!prisma) {
    if (!isServerlessRuntime()) {
      const existing = memoryHistory.get(input.jobId);
      const renders: StoredForgeRender[] = input.renders
        ? input.renders.map((render) => {
            memoryMaskHistory.set(render.rasterKey, render.rasterMaskBase64);
            return {
              slot: render.slot,
              archetype: render.archetype,
              rasterKey: render.rasterKey,
              rasterMaskBase64: render.rasterMaskBase64,
              forgeabilityIndex: render.forgeabilityIndex,
              clientReasonEs: render.clientReasonEs,
            };
          })
        : (existing?.renders ?? []);
      memoryHistory.set(input.jobId, {
        jobId: input.jobId,
        userId: input.userId !== undefined ? input.userId : (existing?.userId ?? null),
        initials: input.initials,
        profile: input.profile,
        useCase: input.useCase,
        school: input.school,
        architecture: input.architecture,
        finial: input.finial,
        strokeCharacter: input.strokeCharacter,
        status: input.status,
        createdAt: existing?.createdAt ?? new Date().toISOString(),
        renders,
      });
    }
    return;
  }
  const baseData = {
    initials: input.initials,
    profile: input.profile,
    useCase: input.useCase,
    school: input.school,
    architecture: input.architecture,
    finial: input.finial,
    strokeCharacter: input.strokeCharacter,
    blacksmithNote: input.blacksmithNote,
    status: input.status as ForgeJobStatus,
    archetypes: input.archetypes,
    costEur: input.costEur,
    retries: input.retries,
    error: input.error ?? null,
    ...(input.userId !== undefined ? { userId: input.userId } : {}),
  };
  try {
    const saved = await prisma.forgeJob.upsert({
      where: { jobId: input.jobId },
      create: { jobId: input.jobId, ...baseData },
      update: baseData,
    });
    if (input.renders && input.renders.length > 0) {
      await Promise.all(
        input.renders.map((render) =>
          prisma.forgeRender.upsert({
            where: { jobId_slot: { jobId: saved.id, slot: render.slot } },
            create: {
              jobId: saved.id,
              slot: render.slot,
              archetype: render.archetype,
              rasterKey: render.rasterKey,
              rasterMaskBase64: render.rasterMaskBase64,
              clientReasonEs: render.clientReasonEs ?? null,
              forgeabilityIndex: render.forgeabilityIndex,
              qualityGate: render.qualityGate ? (render.qualityGate as Prisma.InputJsonValue) : undefined,
            },
            update: {
              archetype: render.archetype,
              rasterKey: render.rasterKey,
              rasterMaskBase64: render.rasterMaskBase64,
              clientReasonEs: render.clientReasonEs ?? null,
              forgeabilityIndex: render.forgeabilityIndex,
              qualityGate: render.qualityGate ? (render.qualityGate as Prisma.InputJsonValue) : undefined,
            },
          }),
        ),
      );
    }
  } catch {
    return;
  }
}

export async function recordRefinedRender(
  externalJobId: string,
  render: ForgeRenderPersistInput,
): Promise<void> {
  const prisma = prismaClient();
  if (!prisma) {
    if (!isServerlessRuntime()) {
      memoryMaskHistory.set(render.rasterKey, render.rasterMaskBase64);
      const job = memoryHistory.get(externalJobId);
      if (job) {
        job.renders = [
          ...job.renders.filter((item) => item.slot !== render.slot),
          {
            slot: render.slot,
            archetype: render.archetype,
            rasterKey: render.rasterKey,
            rasterMaskBase64: render.rasterMaskBase64,
            forgeabilityIndex: render.forgeabilityIndex,
            clientReasonEs: render.clientReasonEs,
          },
        ];
      }
    }
    return;
  }
  try {
    const job = await prisma.forgeJob.findUnique({ where: { jobId: externalJobId }, select: { id: true } });
    if (!job) return;
    await prisma.forgeRender.upsert({
      where: { jobId_slot: { jobId: job.id, slot: render.slot } },
      create: {
        jobId: job.id,
        slot: render.slot,
        archetype: render.archetype,
        rasterKey: render.rasterKey,
        rasterMaskBase64: render.rasterMaskBase64,
        clientReasonEs: render.clientReasonEs ?? null,
        forgeabilityIndex: render.forgeabilityIndex,
      },
      update: {
        rasterKey: render.rasterKey,
        rasterMaskBase64: render.rasterMaskBase64,
        clientReasonEs: render.clientReasonEs ?? null,
        forgeabilityIndex: render.forgeabilityIndex,
      },
    });
  } catch {
    return;
  }
}

export async function getPersistedRenderMask(renderId: string): Promise<Buffer | null> {
  const prisma = prismaClient();
  if (!prisma) {
    const raw = memoryMaskHistory.get(renderId);
    if (!raw) return null;
    const buffer = Buffer.from(raw, "base64");
    return buffer.length > 0 ? buffer : null;
  }
  try {
    const render = await prisma.forgeRender.findFirst({
      where: { rasterKey: renderId },
      select: { rasterMaskBase64: true },
    });
    if (!render?.rasterMaskBase64) return null;
    const buffer = Buffer.from(render.rasterMaskBase64, "base64");
    return buffer.length > 0 ? buffer : null;
  } catch {
    return null;
  }
}

export async function adoptMemoryForgeJobs(fromUserId: string, toUserId: string): Promise<void> {
  if (!fromUserId || !toUserId || fromUserId === toUserId) return;
  for (const job of memoryHistory.values()) {
    if (job.userId === fromUserId) job.userId = toUserId;
  }
}

export async function listUserForgeJobs(userId: string, limit = 30): Promise<SavedForgeJobRecord[]> {
  const prisma = prismaClient();
  if (!prisma) {
    return [...memoryHistory.values()]
      .filter((job) => job.userId === userId && job.status === "COMPLETED" && job.renders.length > 0)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
      .slice(0, limit)
      .map((job) => ({
        jobId: job.jobId,
        initials: job.initials,
        profile: job.profile,
        useCase: job.useCase,
        school: job.school,
        architecture: job.architecture,
        finial: job.finial,
        createdAt: job.createdAt,
        renders: job.renders.map((render) => ({
          renderId: render.rasterKey,
          slot: render.slot,
          archetype: render.archetype,
          archetypeLabel: archetypeLabelFor(render.archetype as ArchetypeV3, job.finial as FinialChoiceV3),
          previewUrl: `/api/forge/preview/${render.rasterKey}`,
          storyUrl: `/api/forge/story/${render.rasterKey}`,
          forgeabilityIndex: render.forgeabilityIndex,
          ...(render.clientReasonEs ? { clientReasonEs: render.clientReasonEs } : {}),
        })),
      }));
  }
  try {
    const jobs = await prisma.forgeJob.findMany({
      where: { userId, status: "COMPLETED" },
      include: {
        renders: {
          where: { rasterMaskBase64: { not: null } },
          orderBy: { slot: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
    return jobs
      .filter((job) => job.renders.length > 0)
      .map((job) => ({
        jobId: job.jobId,
        initials: job.initials,
        profile: job.profile,
        useCase: job.useCase,
        school: job.school,
        architecture: job.architecture,
        finial: job.finial,
        createdAt: job.createdAt.toISOString(),
        renders: job.renders.map((render) => ({
          renderId: render.rasterKey,
          slot: render.slot,
          archetype: render.archetype,
          archetypeLabel: archetypeLabelFor(render.archetype as ArchetypeV3, job.finial as FinialChoiceV3),
          previewUrl: `/api/forge/preview/${render.rasterKey}`,
          storyUrl: `/api/forge/story/${render.rasterKey}`,
          forgeabilityIndex: render.forgeabilityIndex ?? 80,
          ...(render.clientReasonEs ? { clientReasonEs: render.clientReasonEs } : {}),
        })),
      }));
  } catch {
    return [];
  }
}

export interface PersistedRenderInfo {
  jobId: string;
  initials: string;
  school: string;
  profile: string;
  archetype: string;
  forgeabilityIndex: number;
}

export async function getPersistedForgeJobById(jobId: string): Promise<SavedForgeJobRecord | null> {
  const prisma = prismaClient();
  if (!prisma) {
    const job = memoryHistory.get(jobId);
    if (!job || job.renders.length === 0) return null;
    return {
      jobId: job.jobId,
      initials: job.initials,
      profile: job.profile,
      useCase: job.useCase,
      school: job.school,
      architecture: job.architecture,
      finial: job.finial,
      createdAt: job.createdAt,
      renders: job.renders.map((render) => ({
        renderId: render.rasterKey,
        slot: render.slot,
        archetype: render.archetype,
        archetypeLabel: archetypeLabelFor(render.archetype as ArchetypeV3, job.finial as FinialChoiceV3),
        previewUrl: `/api/forge/preview/${render.rasterKey}`,
        storyUrl: `/api/forge/story/${render.rasterKey}`,
        forgeabilityIndex: render.forgeabilityIndex,
        ...(render.clientReasonEs ? { clientReasonEs: render.clientReasonEs } : {}),
      })),
    };
  }
  try {
    const job = await prisma.forgeJob.findUnique({
      where: { jobId },
      include: {
        renders: {
          orderBy: { slot: "asc" },
        },
      },
    });
    if (!job || job.renders.length === 0) return null;
    return {
      jobId: job.jobId,
      initials: job.initials,
      profile: job.profile,
      useCase: job.useCase,
      school: job.school,
      architecture: job.architecture,
      finial: job.finial,
      createdAt: job.createdAt.toISOString(),
      renders: job.renders.map((render) => ({
        renderId: render.rasterKey,
        slot: render.slot,
        archetype: render.archetype,
        archetypeLabel: archetypeLabelFor(render.archetype as ArchetypeV3, job.finial as FinialChoiceV3),
        previewUrl: `/api/forge/preview/${render.rasterKey}`,
        storyUrl: `/api/forge/story/${render.rasterKey}`,
        forgeabilityIndex: render.forgeabilityIndex ?? 80,
        ...(render.clientReasonEs ? { clientReasonEs: render.clientReasonEs } : {}),
      })),
    };
  } catch {
    return null;
  }
}

export async function getPersistedRenderInfo(renderId: string): Promise<PersistedRenderInfo | null> {
  const prisma = prismaClient();
  if (!prisma) {
    for (const job of memoryHistory.values()) {
      const render = job.renders.find((item) => item.rasterKey === renderId);
      if (render) {
        return {
          jobId: job.jobId,
          initials: job.initials,
          school: job.school,
          profile: job.profile,
          archetype: render.archetype,
          forgeabilityIndex: render.forgeabilityIndex,
        };
      }
    }
    return null;
  }
  try {
    const render = await prisma.forgeRender.findFirst({
      where: { rasterKey: renderId },
      include: {
        job: {
          select: {
            jobId: true,
            initials: true,
            school: true,
            profile: true,
          },
        },
      },
    });
    if (!render) return null;
    return {
      jobId: render.job.jobId,
      initials: render.job.initials,
      school: render.job.school,
      profile: render.job.profile,
      archetype: render.archetype,
      forgeabilityIndex: render.forgeabilityIndex ?? 80,
    };
  } catch {
    return null;
  }
}

export function resetMemoryForgeHistory(): void {
  memoryHistory.clear();
  memoryMaskHistory.clear();
}

export interface AiTelemetryInput {
  jobId?: string | null;
  provider: string;
  operation: string;
  model: string;
  status: string;
  latencyMs: number;
  costEur: number;
  detail?: Record<string, unknown>;
}

export async function recordAiTelemetry(input: AiTelemetryInput): Promise<void> {
  const prisma = prismaClient();
  if (!prisma) return;
  try {
    await prisma.aiTelemetry.create({
      data: {
        jobId: input.jobId ?? null,
        provider: input.provider,
        operation: input.operation,
        model: input.model,
        status: input.status,
        latencyMs: Math.max(0, Math.round(input.latencyMs)),
        costEur: input.costEur,
        detail: input.detail ? (input.detail as Prisma.InputJsonValue) : undefined,
      },
    });
  } catch {
    return;
  }
}
