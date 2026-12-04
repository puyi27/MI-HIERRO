import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function read(relativePath: string): string {
  return readFileSync(path.resolve(process.cwd(), relativePath), "utf8");
}

describe("sub-agente hierro-creative-director", () => {
  it("existe con el mismo formato AgentDefinition que los agentes del repositorio", () => {
    const agent = read(".agents/hierro-creative-director.ts");
    expect(agent).toContain("import type { AgentDefinition } from './types/agent-definition'");
    expect(agent).toContain("id: 'hierro-creative-director'");
    expect(agent).toContain("displayName:");
    expect(agent).toContain("model:");
    expect(agent).toContain("spawnerPrompt:");
    expect(agent).toContain("toolNames:");
    expect(agent).toContain("instructionsPrompt:");
    expect(agent).toContain("export default definition");
  });

  it("declara propiedad exclusiva de canon, director y saneador en AGENTS.md", () => {
    const constitution = read("AGENTS.md");
    expect(constitution).toMatch(
      /src\/lib\/ai\/taurineCanon\.ts.*src\/lib\/ai\/geminiDirector\.ts.*src\/lib\/ai\/sanitizeBlacksmithNote\.ts.*hierro-creative-director/,
    );
    expect(constitution).toContain("hierro-creative-director");
  });

  it("incorpora el checklist obligatorio de fidelidad, variedad y viabilidad", () => {
    const agent = read(".agents/hierro-creative-director.ts");
    expect(agent).toMatch(/Fidelidad a la nota del cliente/i);
    expect(agent).toMatch(/Cinco siluetas estructuralmente distintas/i);
    expect(agent).toMatch(/Viabilidad física real/i);
    expect(agent).toContain("forja física");
    expect(agent).toContain("joyería legible a 14 mm");
    expect(agent).toContain("cuero");
    expect(agent).toContain("bordado");
    expect(agent).toContain("28 a 48 palabras");
    expect(agent).toContain("three-prong Spanish ranch crown with small round ball finials");
  });

  it("documenta el prompt operativo en el paquete de prompts", () => {
    const prompt = read(".agents/prompts/08-hierro-creative-director.md");
    expect(prompt).toContain("`hierro-creative-director`");
    expect(prompt).toContain("WELD_ARCHITECTURES");
    expect(prompt).toContain("clientReasonEs");
    expect(prompt).toContain("SIDE_BY_SIDE_PATTERN");
    expect(read(".agents/prompts/README.md")).toContain("08-hierro-creative-director.md");
  });
});
