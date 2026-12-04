# Prompts exhaustivos · MI HIERRO × Google Antigravity

Paquete de prompts para que Antigravity construya, verifique y se corrija solo, con una
autorrevisión objetiva basada en la constitución del repositorio (`AGENTS.md`), no en opiniones.

## Inventario

| Archivo | Agente | Cuándo se usa |
| --- | --- | --- |
| `00-PROMPT-MAESTRO.md` | `forge-director` | Primer mensaje. Orquesta cualquier sprint completo. |
| `01-forge-architect.md` | `forge-architect` | Esquema Prisma y contratos Zod. |
| `02-forge-svg-engine.md` | `forge-svg-engine` | IA, motor vectorial, rasterizado, almacén. |
| `03-forge-ui-artisan.md` | `forge-ui-artisan` | Wizard, componentes, estética editorial. |
| `04-forge-payments-ops.md` | `forge-payments-ops` | Stripe, entrega, correo, seguridad, panel. |
| `05-forge-seo-growth.md` | `forge-seo-growth` | Marketing, landings, legales, sitemap. |
| `06-forge-qa-guard.md` | `forge-qa-guard` | Suites, anti-fuga, compuertas. |
| `08-hierro-creative-director.md` | `hierro-creative-director` | Canon, soldadura de iniciales y prompts Recraft V4. |
| `07-AUTORREVISION-OBJETIVA.md` | todos | Rúbrica binaria de cierre y plantilla de evidencia. |

## Las tres formas de engancharlo en Antigravity

**A · Chat directo (la más simple).** Abre un agente, pega `00-PROMPT-MAESTRO.md` entero y
adjunta el especialista que toque con `@01-forge-architect.md`.

**B · Skills (recomendado para uso repetido).** Antigravity lee `.agents/skills/<nombre>/SKILL.md`
y los invoca por nombre. Los *workflows* con `/nombre` quedaron obsoletos el 19 de octubre de 2026;
no los uses. Copia cada especialista a:
`.agents/skills/forge-architect/SKILL.md`, `.agents/skills/forge-svg-engine/SKILL.md`, etc.,
anteponiendo este frontmatter:

```markdown
---
name: forge-architect
description: Contratos Prisma y Zod de MI HIERRO. Úsala al tocar prisma/ o src/types/.
---
```

**C · Reglas automáticas por ruta.** Antigravity escanea solo los `.md` hijos directos de
`.agents/rules/` y descarta en silencio los que no lleven `trigger` válido. Crea por ejemplo
`.agents/rules/svg-engine.md`:

```markdown
---
trigger: glob
globs: ["src/lib/forge-engine/**", "src/lib/ai/**", "src/app/api/generate/**"]
---

Antes de editar, lee y obedece @.agents/prompts/02-forge-svg-engine.md
```

`AGENTS.md` ya se carga siempre: por eso los prompts **no repiten** la constitución, la aplican.

## Orden de trabajo

1. `00` → línea base (tsc, build, vitest). Si algo ya está en rojo, no se toca: se documenta.
2. `06` → confirmar que la red de seguridad (suites y greps) sigue siendo la misma.
3. El especialista del área, un sprint por agente, sin solapar directorios.
4. `07` → puntuar. Sin puntuación ≥ 95 no hay cierre ni commit.
5. Volver al `00` para el siguiente sprint.

## Regla de oro

Una afirmación sin comando, salida y código de salida no es evidencia. El agente tiene prohibido
escribir "verificado", "funciona" o "en verde" sin el `EXIT=0` que lo respalde. Lo que no se pudo
ejecutar se declara como **no verificado**, nunca como aprobado.

## Mantenimiento

Cuando cambien los hechos del repositorio (número de pruebas, variables de entorno, rutas,
modelo de IA), actualiza la sección «Verdad operativa» del `00` y del especialista afectado en el
mismo commit. Un prompt desactualizado es peor que ninguno: produce confianza falsa.
