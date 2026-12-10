import fs from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const rootDir = process.cwd();

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const base = path.resolve(rootDir, "src", specifier.slice(2));
      for (const candidate of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return nextResolve(pathToFileURL(candidate).href, context);
        }
      }
    }
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      context.parentURL?.startsWith("file:") &&
      !context.parentURL.includes("node_modules")
    ) {
      const parentDir = path.dirname(new URL(context.parentURL).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
      const base = path.resolve(parentDir, specifier);
      for (const candidate of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return nextResolve(pathToFileURL(candidate).href, context);
        }
      }
    }
    return nextResolve(specifier, context);
  },
});

const NEGATIVE_WORDS = /\b(?:no|not|without|never|zero|avoid|none)\b/i;

const [, , rawInitials = "J", rawSchool = "TRADICIONAL", rawNote = "", rawFinial = "AUTO"] = process.argv;

const { forgeSessionRequestSchema } = await import("@/types/forgeV3");
const { sanitizeBlacksmithNote } = await import("@/lib/ai/sanitizeBlacksmithNote");
const { buildFallbackDirector, hyphenWordCount, wordCount } = await import("@/lib/ai/geminiDirector");
const { archetypeLabelFor } = await import("@/lib/ai/taurineCanon");

const request = forgeSessionRequestSchema.parse({
  initials: rawInitials.trim().toUpperCase(),
  profile: "GANADERIA_BRAVA",
  useCase: "FORJA_FISICA",
  school: rawSchool.trim().toUpperCase(),
  architecture: "MAESTRO_AUTO",
  finial: rawFinial.trim().toUpperCase(),
  strokeCharacter: "EQUILIBRADO",
  blacksmithNote: rawNote,
});

const sanitizedNote = sanitizeBlacksmithNote(request.blacksmithNote);
const result = buildFallbackDirector({ request, sanitizedNote, explorationSeed: null });

console.log(
  `MI HIERRO V3 · DRY-RUN (0,00 EUR) | initials=${request.initials} | school=${request.school} | finial=${request.finial} | note="${sanitizedNote.note}"`,
);
console.log(`anatomyBrief: ${result.anatomyBrief}\n`);

result.prompts.forEach((proposal, index) => {
  const title = proposal.title ?? archetypeLabelFor(proposal.archetype, request.finial, request.initials);
  const wCount = wordCount(proposal.prompt);
  const hCount = hyphenWordCount(proposal.prompt);
  const negPass = !NEGATIVE_WORDS.test(proposal.prompt);
  console.log(`[${index + 1}/5] ${proposal.archetype} | ${title}`);
  console.log(`      words=${wCount} | hyphenWords=${hCount} | negativeWords=${negPass ? "PASS (0)" : "FAIL"}`);
  console.log(`      prompt: ${proposal.prompt}\n`);
});
