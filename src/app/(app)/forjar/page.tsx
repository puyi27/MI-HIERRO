import type { Metadata } from "next";
import { PROFILE_TYPES, type ProfileType } from "@/types/forge";
import type { ProfileV3 } from "@/types/forgeV3";
import { ForgeWizard } from "@/components/forge/ForgeWizard";
import { ForgeV3Wizard } from "@/components/forge/v3/ForgeV3Wizard";

export const metadata: Metadata = {
  title: "Forjar mi hierro",
  description:
    "Diseña tu hierro ganadero en cuatro pasos: perfil, iniciales, escuela y visor. Cinco propuestas gratuitas con marca de agua y tarjeta Story 9:16.",
  alternates: { canonical: "/forjar" },
};

function resolveProfile(value: string | undefined): ProfileType {
  if (value && (PROFILE_TYPES as readonly string[]).includes(value)) {
    return value as ProfileType;
  }
  return "ganaderia";
}

function resolveV3Profile(value: string | undefined, profile: ProfileType): ProfileV3 {
  if (value === "yeguada" || value === "yeguada-pre") return "YEGUADA_PRE";
  if (profile === "novillero") return "NOVILLERO";
  if (profile === "particular") return "PARTICULAR";
  return "GANADERIA_BRAVA";
}

export default async function ForjarPage({
  searchParams,
}: {
  searchParams: Promise<{ perfil?: string; cancelado?: string; motor?: string }>;
}) {
  const params = await searchParams;
  const profile = resolveProfile(params.perfil);
  const key = `${profile}-${params.perfil ?? "default"}`;

  if (params.motor === "clasico") {
    return <ForgeWizard key={key} initialProfile={profile} canceled={params.cancelado === "1"} />;
  }

  return <ForgeV3Wizard key={`v3-${key}`} initialProfile={resolveV3Profile(params.perfil, profile)} />;
}
