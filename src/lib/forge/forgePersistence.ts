import { Prisma, PrismaClient, type ForgeJobStatus } from "@prisma/client";

export const KILL_SWITCH_KEY = "forge.kill_switch";
export const RECRAFT_IMAGE_COST_EUR = 0.0225;
export const GEMINI_VISION_BATCH_COST_EUR = 0.0006;
export const RECRAFT_REFINE_COST_EUR = 0.0225;

const globalForPrisma = globalThis as unknown as { forgeV3Prisma?: PrismaClient };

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

export interface ForgeJobRecordInput {
  jobId: string;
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
}

export async function recordForgeJob(input: ForgeJobRecordInput): Promise<void> {
  const prisma = prismaClient();
  if (!prisma) return;
  const data = {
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
  };
  try {
    await prisma.forgeJob.upsert({
      where: { jobId: input.jobId },
      create: { jobId: input.jobId, ...data },
      update: data,
    });
  } catch {
    return;
  }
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
