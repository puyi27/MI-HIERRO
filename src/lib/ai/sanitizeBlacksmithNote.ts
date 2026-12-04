import {
  BLACKSMITH_NOTE_MAX,
  CANON_BLACKLIST,
  FIGURATIVE_REWRITES,
  PROMPT_INJECTION_PATTERNS,
} from "@/lib/ai/taurineCanon";

export interface SanitizedBlacksmithNote {
  note: string;
  adapted: boolean;
  hints: string[];
  removedInjection: boolean;
}

export const BLACKSMITH_NOTE_BLACKLIST = CANON_BLACKLIST;

export function sanitizeBlacksmithNote(raw: string | null | undefined): SanitizedBlacksmithNote {
  const source = (raw ?? "").normalize("NFC");
  let note = source
    .replace(/<[^>]*>/g, " ")
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  let adapted = false;
  let removedInjection = false;

  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    const cleaned = note.replace(pattern, " ");
    if (cleaned !== note) {
      note = cleaned;
      removedInjection = true;
      adapted = true;
    }
  }

  const hints = new Set<string>();
  for (const rule of FIGURATIVE_REWRITES) {
    const rewritten = note.replace(rule.pattern, rule.replacementEs);
    if (rewritten !== note) {
      note = rewritten;
      hints.add(rule.hintEn);
      adapted = true;
    }
  }

  const trimmed = note.replace(/\s+/g, " ").trim();
  const capped = trimmed.slice(0, BLACKSMITH_NOTE_MAX).trim();
  if (capped !== source.trim()) adapted = true;

  return {
    note: capped,
    adapted,
    hints: [...hints],
    removedInjection,
  };
}
