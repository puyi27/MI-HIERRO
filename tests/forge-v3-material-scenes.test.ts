import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  BURLADERO_PAINTS,
  BURLADERO_PAINT_IDS,
  CAPOTE_INKS,
  CAPOTE_INK_IDS,
  CAPOTE_THREADS,
  CAPOTE_THREAD_IDS,
  DEFAULT_SHOWCASE_CONFIG,
  MATERIAL_SCENES,
  MATERIAL_VIEW_MODES,
  POLO_COLORS,
  POLO_COLOR_IDS,
  buildStoryMaterialUrl,
  defaultMaterialForProfile,
  extractIronWeightFromLuminance,
  materialsForProfile,
  parseStoryMaterialQuery,
} from "@/lib/forge/materialScenes";

describe("escaparate de taller y escenas PBR", () => {
  it("define las ocho vistas canónicas y sus bases fotográficas limpias en public/mockups a escala realista", () => {
    expect(MATERIAL_VIEW_MODES).toEqual([
      "tecnica",
      "burladero",
      "forja",
      "cuero",
      "polo",
      "capote",
      "sello",
      "cancela",
    ]);
    for (const mode of MATERIAL_VIEW_MODES) {
      const spec = MATERIAL_SCENES[mode];
      expect(spec.label.length).toBeGreaterThan(3);
      if (mode === "tecnica") {
        expect(spec.imagePath).toBeNull();
      } else {
        const expectedPath = `/mockups/${mode}.webp`;
        expect(spec.imagePath).toBe(expectedPath);
        const filePath = path.resolve(process.cwd(), "public", expectedPath.replace(/^\//, ""));
        expect(fs.existsSync(filePath)).toBe(true);
      }
    }
    expect(MATERIAL_SCENES.polo.projection.widthRatio).toBeLessThanOrEqual(0.3);
    expect(MATERIAL_SCENES.capote.projection.widthRatio).toBeLessThanOrEqual(0.38);
    expect(MATERIAL_SCENES.sello.projection.shape).toBe("oval");
    expect(MATERIAL_SCENES.sello.projection.widthRatio).toBeLessThan(0.4);
    expect(MATERIAL_SCENES.cuero.projection.widthRatio).toBeLessThanOrEqual(0.42);
    expect(MATERIAL_SCENES.burladero.projection.widthRatio).toBeLessThanOrEqual(0.32);
    expect(MATERIAL_SCENES.forja.projection.widthRatio).toBeLessThanOrEqual(0.55);
    expect(MATERIAL_SCENES.cancela.projection.widthRatio).toBeLessThanOrEqual(0.3);
  });

  it("expone acabados de burladero, tintas de capote, colores de polo e hilos con Rosa Capote", () => {
    expect(CAPOTE_INK_IDS).toEqual(["NEGRA", "AZUL", "GRANA"]);
    expect(BURLADERO_PAINT_IDS).toEqual(["BLANCO_CAL", "ORO_ALBERO"]);
    expect(POLO_COLOR_IDS).toEqual(["MARINO", "VERDE_BOTELLA", "BURDEOS", "ROSA_CAPOTE", "BLANCO"]);
    expect(CAPOTE_THREAD_IDS).toEqual(["ORO", "PLATA", "AZABACHE", "ROSA_CAPOTE"]);
    for (const ink of CAPOTE_INK_IDS) expect(CAPOTE_INKS[ink].hex).toMatch(/^#[0-9A-F]{6}$/i);
    for (const paint of BURLADERO_PAINT_IDS) expect(BURLADERO_PAINTS[paint].swatchHex).toMatch(/^#[0-9A-F]{6}$/i);
    for (const color of POLO_COLOR_IDS) expect(POLO_COLORS[color].hex).toMatch(/^#[0-9A-F]{6}$/i);
    for (const thread of CAPOTE_THREAD_IDS) expect(CAPOTE_THREADS[thread].baseHex).toMatch(/^#[0-9A-F]{6}$/i);
  });

  it("cura los soportes visibles por perfil manteniendo capote solo en Novillero y burladero en fincas/ganaderías", () => {
    expect(materialsForProfile("NOVILLERO")).toContain("capote");
    expect(materialsForProfile("YEGUADA_PRE")).not.toContain("capote");
    expect(materialsForProfile("GANADERIA_BRAVA")).not.toContain("capote");
    expect(materialsForProfile("PARTICULAR")).not.toContain("capote");
    expect(materialsForProfile("PARTICULAR")).toContain("burladero");
    expect(materialsForProfile("GANADERIA_BRAVA")).toContain("burladero");
    expect(materialsForProfile("YEGUADA_PRE")[0]).toBe("cuero");
    expect(materialsForProfile("PARTICULAR")[0]).toBe("cancela");
    expect(materialsForProfile("GANADERIA_BRAVA")[0]).toBe("forja");
    expect(materialsForProfile("NOVILLERO")[0]).toBe("capote");
  });

  it("abre por defecto en el material acorde al perfil y uso del Paso 1", () => {
    expect(defaultMaterialForProfile("GANADERIA_BRAVA", "FORJA_FISICA")).toBe("forja");
    expect(defaultMaterialForProfile("NOVILLERO", "BORDADO_CAPOTE")).toBe("capote");
    expect(defaultMaterialForProfile("YEGUADA_PRE", "FORJA_FISICA")).toBe("cuero");
    expect(defaultMaterialForProfile("PARTICULAR", "JOYERIA_SELLO")).toBe("sello");
    expect(defaultMaterialForProfile("PARTICULAR", "DIGITAL")).toBe("burladero");
    expect(defaultMaterialForProfile("PARTICULAR", "FORJA_FISICA")).toBe("cancela");
  });

  it("aísla únicamente la tinta oscura del hierro evitando extruir la marca de agua clara ni el dominio", () => {
    expect(extractIronWeightFromLuminance(18, 0.5, 0.5)).toBe(1);
    expect(extractIronWeightFromLuminance(212, 0.5, 0.5)).toBe(0);
    expect(extractIronWeightFromLuminance(243, 0.5, 0.5)).toBe(0);
    expect(extractIronWeightFromLuminance(18, 0.85, 0.94)).toBe(0);
    expect(extractIronWeightFromLuminance(18, 0.02, 0.5)).toBe(0);
  });

  it("serializa y analiza los parámetros de material para la Story 9:16", () => {
    const urlBrasa = buildStoryMaterialUrl("/api/forge/story/job-r0", {
      ...DEFAULT_SHOWCASE_CONFIG,
      mode: "forja",
      forjaState: "brasa",
    });
    expect(urlBrasa).toBe("/api/forge/story/job-r0?material=brasa");
    expect(parseStoryMaterialQuery(new URL(`http://localhost${urlBrasa}`))).toMatchObject({
      mode: "forja",
      brasa: true,
    });

    const urlCapote = buildStoryMaterialUrl("/api/forge/story/job-r0", {
      ...DEFAULT_SHOWCASE_CONFIG,
      mode: "capote",
      capoteInk: "AZUL",
    });
    expect(urlCapote).toBe("/api/forge/story/job-r0?material=capote&ink=AZUL");
    expect(parseStoryMaterialQuery(new URL(`http://localhost${urlCapote}`))).toMatchObject({
      mode: "capote",
      capoteInk: "AZUL",
    });

    const urlBurladero = buildStoryMaterialUrl("/api/forge/story/job-r0", {
      ...DEFAULT_SHOWCASE_CONFIG,
      mode: "burladero",
      burladeroPaint: "ORO_ALBERO",
    });
    expect(parseStoryMaterialQuery(new URL(`http://localhost${urlBurladero}`))).toMatchObject({
      mode: "burladero",
      burladeroPaint: "ORO_ALBERO",
    });

    const urlPolo = buildStoryMaterialUrl("/api/forge/story/job-r0", {
      ...DEFAULT_SHOWCASE_CONFIG,
      mode: "polo",
      poloColor: "BURDEOS",
      poloThread: "AZABACHE",
    });
    expect(parseStoryMaterialQuery(new URL(`http://localhost${urlPolo}`))).toMatchObject({
      mode: "polo",
      poloColor: "BURDEOS",
      poloThread: "AZABACHE",
    });

    expect(parseStoryMaterialQuery(new URL("http://localhost/api/forge/story/job-r0")).mode).toBe("tecnica");
  });
});
