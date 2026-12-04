# SPRINT BOARD — MI HIERRO V3

## Estado verificado del repositorio (2026-12-02)

| Comprobación | Resultado |
| --- | --- |
| Repositorio git (`.git`) | **Ausente**. G5 (`git-curator`, commit atómico) no puede ejecutarse en este checkout. |
| `node_modules/` | **Vacío** (0 paquetes). G1 y G2 exigen `npm install` previo. |
| Layout del código | Raíz: `app/`, `lib/`, `components/`. **No hay `src/`**, así que toda la tabla de propiedad de `AGENTS.md` (`src/lib/ai/`, `src/app/api/forge/`…) apunta a rutas inexistentes. |
| Prisma / Neon / pgvector | **No existen** (`prisma/`, `@prisma/client`, migraciones: 0). `1.1` no "amplía" esquema: lo crea desde cero. |
| Stripe / Bizum / Resend / Upstash | **No existen** en `package.json` ni en `app/api/`. Sprint 2 completo parte de cero. |
| `/admin` | **No existe**. `/admin` 2.0 (Sprint 3.3) parte de cero. |
| `tests/`, `vitest`, `zod`, `sharp` | **No declarados**. `sharp` se usa en `scripts/setup-recraft-styles-v4.mjs` sin estar en `dependencies` (fallaría en un checkout limpio). |
| `.agents/state/SPRINT_BOARD.md` | Creado por esta sesión (no existía). |
| Base V1 "aprobada" | Parcial: hay estética, landings y un motor Recraft V3 **funcional**, pero no Prisma/Stripe/Resend/Redis/admin. |

### Desviaciones que rompen compuertas hoy

1. **Fuga de SVG activa (G3 en rojo).** `lib/recraft/service.ts` devuelve `format: "svg"`, `svg` y `mimeType: "image/svg+xml"`; `components/recraft/recraft-studio.tsx` ofrece "Descargar SVG" en el flujo gratuito. Contradice la Regla 2. Debe sanearse **antes** de construir encima.
2. **`.env.example` apunta al modelo equivocado.** `RECRAFT_MODEL=recraftv3` (V3), no V4.
3. **Doble árbol de código latente.** La especificación ordena crear en `src/lib/ai/`; el código vive en `lib/`. Decidir una sola convención antes de escribir la primera línea de `1.2`, o el proyecto se parte en dos.

### Activos aprovechables

- `scripts/setup-recraft-styles-v4.mjs` ya normaliza muestras y crea `style_id` para `recraftv4_styles` y `recraftv3` por escuela, emitiendo `RECRAFT_STYLE_V4_*` / `RECRAFT_STYLE_V3_*`. Es el semillero de la tabla `RecraftStyle` (`1.1`).
- `.agents/skills/svg-forge/SKILL.md` ya codifica la auditoría anti-fuga de `G3`.

---

## Reparto por sesiones de cuota

Regla: **una sesión cierra una compuerta, no un sprint.** Cada sesión termina con `npx tsc --noEmit && npm run build` en verde y este tablero actualizado. Si la sesión se agota a mitad, el siguiente paso concreto queda escrito aquí y la sesión siguiente no relee el repositorio.

| Sesión | Alcance | Compuertas |
| --- | --- | --- |
| **S0** | `npm install` + dependencias base (`prisma`, `zod`, `sharp`, `@upstash/redis`, `sonner`, `@radix-ui/*`, `react-hook-form`, `gsap`, `@gsap/react`), `tests/` + `vitest`. Sanear fuga SVG de `/api/recraft/generate` y `.env.example`. | G1, G3 (parcial) |
| **S1** | `1.1` contratos Zod + `prisma/schema.prisma` (`RecraftStyle`, campos V3 en `Design`, telemetría IA, Kill Switch). | G1, G2 (esquemas) |
| **S2** | `1.2` `taurineCanon.ts` + `sanitizeBlacksmithNote.ts` con tests. | G1, G2 |
| **S3** | `1.3` `geminiDirector.ts` + `recraftV4Client.ts` (matriz V3/V4, micro-ráfagas, 502 limpio) con mocks. | G1, G2 |
| **S4** | `1.4` Quality Gate dual, SSE + Redis, cuotas, `/api/forge/refine`, entregables `sharp` 720² y Story 9:16. | G1, G2, G3 |
| **S5** | `1.5` wizard de 6 controles + ritual "La Fragua" + `StepWorld`. | G1, G2, G4 |
| **S6+** | Sprint 2 y Sprint 3 con la misma granularidad (vectorización, pgvector+Modal, Stripe/Bizum; luego arte, PreviewCanvas, `/admin` 2.0). | G1–G5 |

`G4` (`browser-use` en `390x844` y `1440x900`) solo en sesiones con cambio de interfaz: S5, Sprint 3. Ejecutarlo en sesiones de backend consume cuota sin aportar señal.

---

## Próximo paso concreto

S0: instalar dependencias, corregir `.env.example` a variables V4 y retirar la entrega SVG del endpoint gratuito, de modo que `G3` quede en verde antes de añadir superficie nueva.

## Bitácora

- 2026-12-02 · Sesión de diagnóstico: inventario del repositorio, identificación de las 3 desviaciones y reparto por sesiones. Sin cambios en código de aplicación.
