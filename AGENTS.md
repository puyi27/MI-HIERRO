# MI HIERRO V3 — Constitución de Orquestación Autónoma

## Misión
Evolucionar el repositorio `puyi27/mi-hierro` hacia **MI HIERRO V3** (Next.js App Router + TypeScript estricto + Node.js 22+ en Vercel Fluid Compute): plataforma móvil-first para diseñar hierros ganaderos españoles auténticos mediante arquitectura híbrida sobre **Recraft V4 Styles** (raster 1K, `style_match: "precise"`), canon morfológico manual (`taurineCanon.ts`), compilador y Quality Gate con **Gemini 2.5 Flash-Lite**, streaming SSE con respaldo en Upstash Redis, vectorización industrial bajo demanda tras pago en Stripe/Bizum y motor de similitud visual sobre Neon `pgvector` + Modal.

## Reglas Técnicas Innegociables
1. Cero comentarios en el código de producción (ni inline ni JSDoc). Usa identificadores semánticos y tipado estricto.
2. **Aislamiento estructural anti-fuga de SVG:** en el plan gratuito (0 €) NO se vectoriza ningún hierro y el navegador NUNCA recibe SVG limpio ni rutas `<path>` descargables. Las vistas previas gratuitas (720x720) y la tarjeta Story 9:16 (1080x1920) se generan rasterizadas con marca de agua en servidor mediante `sharp`.
3. **Aislamiento estricto Recraft V3 vs V4:** nunca enviar parámetros exclusivos de V3 (`style` curado, `negative_prompt`, `text_layout`, `artistic_level`) a `recraftv4_styles` ni a `recraftv4_1`. Reservar `recraftv3` y los `v3_inpaint_style_id` exclusivamente para operaciones de `inpaint` (o `imageToImage` si se configura por variable de entorno).
4. **Cero secretos en prompts o archivos versionados:** nunca escribir claves API reales en código ni en `.agents/`. Usar únicamente `.env.example` y `process.env`.
5. **Canon taurino y privacidad:** los prompts a Recraft contienen exclusivamente las 1–3 iniciales en orden estricto izquierda-derecha y descriptores geométricos de forja; jamás datos personales completos, cabezas de toro literales ni estética western estadounidense.
6. **Marco legal visible:** mantener siempre la distinción entre diseño gráfico, identificación oficial ganadera (RD 787/2023) y registro de marca (RUCTL, OEPM, EUIPO, OMPI).
7. **Estética oscura forjada validada (mobile-first 390x844):** `#0C0B0A` fondo carbón, `#151311` superficie elevada, `#282622` bordes metálicos, `#C89B63` acento bronce/forja y `#F2E9DA` marfil.
8. **Motor procedural retirado del flujo principal:** `src/lib/forge-engine/` (`opentype.js` + `paper.js`) deja de ser el motor principal y no entra en el bundle del servidor de generación.

## Propiedad Estricta de Directorios
- `.agents/state/` -> `forge-director`
- `src/lib/ai/taurineCanon.ts`, `src/lib/ai/geminiDirector.ts`, `src/lib/ai/sanitizeBlacksmithNote.ts` -> `hierro-creative-director`
- `prisma/`, `src/types/` -> `forge-architect`
- `src/lib/ai/`, `src/lib/forge-engine/`, `src/app/api/forge/`, `src/app/api/generate/`, `src/app/api/preview/`, `src/app/api/story/` -> `forge-svg-engine`
- `src/app/(app)/`, `src/components/`, `src/app/globals.css` -> `forge-ui-artisan`
- `src/lib/stripe/`, `src/lib/email/`, `src/lib/security/`, `src/app/api/checkout/`, `src/app/api/webhooks/`, `src/app/api/leads/`, `src/app/descarga/`, `src/app/api/admin/` -> `forge-payments-ops`
- `src/app/(marketing)/`, `src/app/sitemap.ts`, `src/app/robots.ts` -> `forge-seo-growth`
- `tests/` -> `forge-qa-guard`

## Protocolo de Coordinación y Autorreparación
- Todo trabajo se orquesta vía `forge-director` y se registra en `.agents/state/SPRINT_BOARD.md`.
- Todo especialista devuelve un bloque `HANDOFF_REPORT` al finalizar.
- `hierro-creative-director` responde del canon morfológico y del prompt de Recraft: fidelidad a la nota del cliente, cinco siluetas estructuralmente distintas y viabilidad física real (forja, joyería, cuero o bordado). Devuelve `HANDOFF_REPORT` como el resto.
- Ningún sprint cierra sin superar G1 (`npx tsc --noEmit && npm run build`), G2 (`npx vitest run`), G3 (auditoría anti-fuga SVG y secretos), G4 (`browser-use` en `390x844` y `1440x900`) y G5 (`code-reviewer` + `git-curator`).
- Límite máximo: 3 reintentos automáticos por incidencia; al cuarto fallo, documentar en `.agents/state/BLOCKERS.md` y pausar.