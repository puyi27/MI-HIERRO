import type { ReactNode } from "react";
import type { ArchitectureV3 } from "@/types/forgeV3";

const GLYPHS: Record<ArchitectureV3, ReactNode> = {
  MAESTRO_AUTO: (
    <>
      <circle cx="24" cy="24" r="13" />
      <path d="M24 11v26M11 24h26" />
    </>
  ),
  INICIAL_PROTAGONISTA: (
    <>
      <rect x="13" y="9" width="22" height="30" />
      <path d="M19 16v16M29 16v16" />
    </>
  ),
  LIGADURA_ENLAZADA: (
    <>
      <circle cx="18" cy="24" r="8" />
      <circle cx="30" cy="24" r="8" />
    </>
  ),
  HERRADURA_ARO: (
    <>
      <path d="M14 36V26a10 10 0 0 1 20 0v10" />
      <path d="M14 36h3M31 36h3" />
    </>
  ),
  SELLO_UN_TRAZO: (
    <>
      <path d="M24 8l14 6v11c0 8-6 13-14 17-8-4-14-9-14-17V14z" />
      <path d="M24 15v20" />
    </>
  ),
};

export function ArchitectureGlyph({ architecture, className }: { architecture: ArchitectureV3; className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.15"
      strokeLinecap="square"
      aria-hidden
      className={className}
    >
      {GLYPHS[architecture]}
    </svg>
  );
}
