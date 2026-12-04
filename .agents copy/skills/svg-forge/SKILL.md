name: svg-forge
description: Audita el motor generativo híbrido Recraft V4 + Quality Gate y garantiza el aislamiento estricto de SVG en el plan gratuito de MI HIERRO V3.

1. Verifica en `src/lib/ai/recraftV4Client.ts` que las llamadas a `recraftv4_styles` y `recraftv4_1` nunca incluyan parámetros incompatibles de V3 (`negative_prompt`, `text_layout`, `artistic_level`, `style`) y envíen siempre `controls` bicromáticos `#000000` / `#FFFFFF`.
2. Confirma que `src/lib/ai/taurineCanon.ts` y `src/lib/ai/sanitizeBlacksmithNote.ts` bloquean figuras animales, estética western y render 3D antes de invocar a Gemini/Recraft.
3. Comprueba que el Quality Gate dual ejecuta primero las heurísticas `sharp` (tinta 6%-32%, margen 24 px, <= 14 componentes) y después la auditoría en lote de Gemini Flash-Lite con un tope estricto de 1 reintento por slot.
4. Verifica que el endpoint SSE de generación corre en runtime Node.js, persiste estados en Upstash Redis con TTL y permite reconexión por polling.
5. Confirma que ningún endpoint del plan gratuito (`/api/forge/*`, `/api/preview`, `/api/story`) devuelve `image/svg+xml` ni código `<svg>`/`<path>`, entregando únicamente rasters con marca de agua vía `sharp`.
6. Confirma que `opentype.js` y `paper.js` no se importan en las rutas activas de generación de servidor.