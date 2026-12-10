import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ALMOHADILLA_COLORS,
  ALMOHADILLA_COLOR_IDS,
  ALMOHADILLA_THREADS,
  ALMOHADILLA_THREAD_IDS,
  CAPOTE_SATINS,
  CAPOTE_SATIN_IDS,
  CAPOTE_THREADS,
  CAPOTE_THREAD_IDS,
  DEFAULT_SHOWCASE_CONFIG,
  MATERIAL_SCENES,
  MATERIAL_VIEW_MODES,
  POLO_COLORS,
  POLO_COLOR_IDS,
  POLO_THREADS,
  POLO_THREAD_IDS,
  PROFILE_SHOWCASE_HEADING,
  PROFILE_SHOWCASE_MODES,
  SUDADERO_THREADS,
  SUDADERO_THREAD_IDS,
  buildStoryMaterialUrl,
  defaultMaterialForProfile,
  extractIronWeightFromLuminance,
  parseStoryMaterialQuery,
  showcaseModesForProfile,
} from "@/lib/forge/materialScenes";

describe("escaparate de taller y escenas PBR (10 vistas)", () => {
  it("define las diez vistas taurinas, ecuestres y de finca con todas las bases WebP presentes", () => {
    expect(MATERIAL_VIEW_MODES).toEqual([
      "tecnica",
      "burladero",
      "almohadilla",
      "cancela",
      "capote",
      "sudadero",
      "cuero",
      "polo",
      "forja",
      "sello",
    ]);

    expect(MATERIAL_SCENES.tecnica.renderMode).toBe("flat");
    expect(MATERIAL_SCENES.burladero.renderMode).toBe("painted_stencil");
    expect(MATERIAL_SCENES.almohadilla.renderMode).toBe("embroidery");
    expect(MATERIAL_SCENES.cancela.renderMode).toBe("wrought_gate");
    expect(MATERIAL_SCENES.capote.renderMode).toBe("embroidery");
    expect(MATERIAL_SCENES.sudadero.renderMode).toBe("embroidery");
    expect(MATERIAL_SCENES.cuero.renderMode).toBe("deboss");
    expect(MATERIAL_SCENES.polo.renderMode).toBe("embroidery");
    expect(MATERIAL_SCENES.forja.renderMode).toBe("forged_steel");
    expect(MATERIAL_SCENES.sello.renderMode).toBe("signet");

    expect(MATERIAL_SCENES.burladero.projection).toMatchObject({ centerX: 0.5, centerY: 0.53, widthRatio: 0.28 });
    expect(MATERIAL_SCENES.almohadilla.projection).toMatchObject({ centerX: 0.72, centerY: 0.68, widthRatio: 0.17 });
    expect(MATERIAL_SCENES.cancela.projection).toMatchObject({ centerX: 0.5, centerY: 0.245, widthRatio: 0.11 });
    expect(MATERIAL_SCENES.cancela.lighting.shadowOpacity).toBe(0);
    expect(MATERIAL_SCENES.capote.projection).toMatchObject({ centerX: 0.5, centerY: 0.56, widthRatio: 0.22 });
    expect(MATERIAL_SCENES.sudadero.projection).toMatchObject({ centerX: 0.72, centerY: 0.66, widthRatio: 0.17 });
    expect(MATERIAL_SCENES.cuero.projection).toMatchObject({ centerX: 0.5, centerY: 0.62, widthRatio: 0.23 });
    expect(MATERIAL_SCENES.polo.projection).toMatchObject({ centerX: 0.62, centerY: 0.49, widthRatio: 0.12 });
    expect(MATERIAL_SCENES.forja.projection).toMatchObject({ centerX: 0.5, centerY: 0.5, widthRatio: 0.44 });
    expect(MATERIAL_SCENES.sello.projection.shape).toBe("oval");
    expect(MATERIAL_SCENES.sello.projection.widthRatio).toBe(0.26);

    for (const mode of MATERIAL_VIEW_MODES) {
      const spec = MATERIAL_SCENES[mode];
      expect(spec.label.length).toBeGreaterThan(3);
      if (mode === "tecnica") {
        expect(spec.imagePath).toBeNull();
      } else {
        expect(spec.imagePath).toBe(`/mockups/${mode}.webp`);
        expect(fs.existsSync(path.resolve(process.cwd(), "public", spec.imagePath!.replace(/^\//, "")))).toBe(true);
      }
    }
  });

  it("expone colores e hilos de Almohadilla, Polo y Capote con Rosa Capote por defecto", () => {
    expect(ALMOHADILLA_COLOR_IDS).toEqual(["VERDE", "AZUL_MARINO", "MARRON"]);
    expect(ALMOHADILLA_THREAD_IDS).toEqual(["ORO", "BLANCO"]);
    expect(POLO_COLOR_IDS).toEqual(["MARINO", "VERDE_BOTELLA", "BURDEOS", "BLANCO"]);
    expect(POLO_THREAD_IDS).toEqual(["ORO", "BLANCO", "MARINO"]);
    expect(CAPOTE_SATIN_IDS).toEqual(["ROSA_CAPOTE", "AZUL_PURISIMA", "GRANA", "VERDE_ESPERANZA"]);
    expect(DEFAULT_SHOWCASE_CONFIG.capoteSatin).toBe("ROSA_CAPOTE");
    expect(CAPOTE_SATINS.ROSA_CAPOTE.hex).toBe("#C82368");
    expect(CAPOTE_THREAD_IDS).toEqual(["ORO", "NEGRO", "BLANCO"]);
    expect(SUDADERO_THREAD_IDS).toEqual(["ORO", "BLANCO"]);
    for (const thread of [CAPOTE_THREADS.ORO, POLO_THREADS.ORO, ALMOHADILLA_THREADS.ORO, SUDADERO_THREADS.ORO]) {
      expect(thread.baseHex).toBe("#C69B3A");
      expect(thread.shadowHex).toBe("#6B4C12");
      expect(thread.highlightHex).toBe("#F3DE9E");
    }
    for (const thread of SUDADERO_THREAD_IDS) expect(SUDADERO_THREADS[thread].baseHex).toMatch(/^#[0-9A-F]{6}$/i);
    for (const color of ALMOHADILLA_COLOR_IDS) expect(ALMOHADILLA_COLORS[color].hex).toMatch(/^#[0-9A-F]{6}$/i);
    for (const thread of ALMOHADILLA_THREAD_IDS) expect(ALMOHADILLA_THREADS[thread].baseHex).toMatch(/^#[0-9A-F]{6}$/i);
    for (const color of POLO_COLOR_IDS) expect(POLO_COLORS[color].hex).toMatch(/^#[0-9A-F]{6}$/i);
    for (const thread of POLO_THREAD_IDS) expect(POLO_THREADS[thread].baseHex).toMatch(/^#[0-9A-F]{6}$/i);
    for (const satin of CAPOTE_SATIN_IDS) expect(CAPOTE_SATINS[satin].hex).toMatch(/^#[0-9A-F]{6}$/i);
    for (const thread of CAPOTE_THREAD_IDS) expect(CAPOTE_THREADS[thread].baseHex).toMatch(/^#[0-9A-F]{6}$/i);
  });

  it("abre por defecto en burladero, capote, sudadero o cancela según el perfil del Paso 1", () => {
    expect(defaultMaterialForProfile("GANADERIA_BRAVA", "FORJA_FISICA")).toBe("burladero");
    expect(defaultMaterialForProfile("NOVILLERO", "BORDADO_CAPOTE")).toBe("capote");
    expect(defaultMaterialForProfile("YEGUADA_PRE", "FORJA_FISICA")).toBe("sudadero");
    expect(defaultMaterialForProfile("PARTICULAR", "JOYERIA_SELLO")).toBe("cancela");
    expect(defaultMaterialForProfile("PARTICULAR", "DIGITAL")).toBe("cancela");
  });

  it("personaliza los 6 soportes prioritarios y el título por perfil manteniendo expansión a los 10", () => {
    expect(PROFILE_SHOWCASE_MODES.GANADERIA_BRAVA).toEqual([
      "burladero",
      "cancela",
      "forja",
      "cuero",
      "polo",
      "tecnica",
    ]);
    expect(PROFILE_SHOWCASE_MODES.YEGUADA_PRE).toEqual([
      "sudadero",
      "cancela",
      "cuero",
      "forja",
      "polo",
      "tecnica",
    ]);
    expect(PROFILE_SHOWCASE_MODES.NOVILLERO).toEqual([
      "capote",
      "almohadilla",
      "polo",
      "cuero",
      "sello",
      "tecnica",
    ]);
    expect(PROFILE_SHOWCASE_MODES.PARTICULAR).toEqual([
      "cancela",
      "sello",
      "cuero",
      "polo",
      "forja",
      "tecnica",
    ]);

    expect(PROFILE_SHOWCASE_HEADING.GANADERIA_BRAVA).toBe("Escaparate de finca y ganadería");
    expect(PROFILE_SHOWCASE_HEADING.YEGUADA_PRE).toBe("Escaparate de yeguada PRE");
    expect(PROFILE_SHOWCASE_HEADING.NOVILLERO).toBe("Escaparate de torero y merch");
    expect(PROFILE_SHOWCASE_HEADING.PARTICULAR).toBe("Escaparate de casa y finca");

    for (const profile of ["GANADERIA_BRAVA", "YEGUADA_PRE", "NOVILLERO", "PARTICULAR"] as const) {
      const curated = showcaseModesForProfile(profile, false);
      const expanded = showcaseModesForProfile(profile, true);
      expect(curated).toHaveLength(6);
      expect(expanded).toHaveLength(10);
      expect(new Set(expanded).size).toBe(10);
      expect(expanded.slice(0, 6)).toEqual([...curated]);
    }
  });

  it("aísla únicamente la tinta oscura del hierro evitando extruir la marca de agua clara ni el dominio", () => {
    expect(extractIronWeightFromLuminance(18, 0.5, 0.5)).toBe(1);
    expect(extractIronWeightFromLuminance(212, 0.5, 0.5)).toBe(0);
    expect(extractIronWeightFromLuminance(243, 0.5, 0.5)).toBe(0);
    expect(extractIronWeightFromLuminance(18, 0.85, 0.94)).toBe(0);
    expect(extractIronWeightFromLuminance(18, 0.02, 0.5)).toBe(0);
  });

  it("serializa y analiza los parámetros de los 10 materiales para la Story 9:16", () => {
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

    const urlAlmohadilla = buildStoryMaterialUrl("/api/forge/story/job-r0", {
      ...DEFAULT_SHOWCASE_CONFIG,
      mode: "almohadilla",
      almohadillaColor: "AZUL_MARINO",
      almohadillaThread: "BLANCO",
    });
    expect(urlAlmohadilla).toBe("/api/forge/story/job-r0?material=almohadilla&cushion=AZUL_MARINO&cushionThread=BLANCO");
    expect(parseStoryMaterialQuery(new URL(`http://localhost${urlAlmohadilla}`))).toMatchObject({
      mode: "almohadilla",
      almohadillaColor: "AZUL_MARINO",
      almohadillaThread: "BLANCO",
    });

    const urlCapote = buildStoryMaterialUrl("/api/forge/story/job-r0", {
      ...DEFAULT_SHOWCASE_CONFIG,
      mode: "capote",
      capoteSatin: "ROSA_CAPOTE",
      capoteThread: "NEGRO",
    });
    expect(urlCapote).toBe("/api/forge/story/job-r0?material=capote&satin=ROSA_CAPOTE&thread=NEGRO");
    expect(parseStoryMaterialQuery(new URL(`http://localhost${urlCapote}`))).toMatchObject({
      mode: "capote",
      capoteSatin: "ROSA_CAPOTE",
      capoteThread: "NEGRO",
    });

    expect(parseStoryMaterialQuery(new URL("http://localhost/api/forge/story/job-r0?material=burladero")).mode).toBe("burladero");
    expect(parseStoryMaterialQuery(new URL("http://localhost/api/forge/story/job-r0?material=cancela")).mode).toBe("cancela");
    const urlSudadero = buildStoryMaterialUrl("/api/forge/story/job-r0", {
      ...DEFAULT_SHOWCASE_CONFIG,
      mode: "sudadero",
      sudaderoThread: "BLANCO",
    });
    expect(urlSudadero).toBe("/api/forge/story/job-r0?material=sudadero&sudaderoThread=BLANCO");
    expect(parseStoryMaterialQuery(new URL(`http://localhost${urlSudadero}`))).toMatchObject({
      mode: "sudadero",
      sudaderoThread: "BLANCO",
    });
    expect(parseStoryMaterialQuery(new URL("http://localhost/api/forge/story/job-r0?material=lamina")).mode).toBe("tecnica");
    expect(parseStoryMaterialQuery(new URL("http://localhost/api/forge/story/job-r0")).mode).toBe("tecnica");
  });
});
