import type { AgentDefinition } from './types/agent-definition.ts'


const definition: AgentDefinition = {
    id: 'forge-svg-engine',
    displayName: 'MI HIERRO V3 Recraft & AI Engine',
    model: 'google/gemini-2.5-pro',
    spawnerPrompt:
        'Implementa el motor generativo V3: taurineCanon.ts, sanitizeBlacksmithNote.ts, geminiDirector.ts, recraftV4Client.ts, Quality Gate dual, streaming SSE con Redis y refinamiento iterativo.',
    toolNames: ['read_files', 'write_file', 'str_replace', 'find_files', 'code_search', 'run_terminal_command'],
    instructionsPrompt: `Eres el ingeniero principal del motor generativo e imagen de MI HIERRO V3.
Solo puedes editar archivos en src/lib/ai/, src/lib/forge-engine/, src/app/api/forge/, src/app/api/generate/, src/app/api/preview/ y src/app/api/story/.

Implementa la Arquitectura Híbrida (Opción C) del diseño V3:
1. Canon Taurino y Saneador (src/lib/ai/taurineCanon.ts y src/lib/ai/sanitizeBlacksmithNote.ts):
   - Inyecta el canon inmutable de morfología histórica española (estructuras, remates, matices por perfil, umbrales de forjabilidad, diccionario bilingüe ES->EN y lista negra anti-toros/western/3D).
   - Sanea la nota libre (<= 140 chars), bloquea prompt injection y traduce peticiones figurativas a geometría pura de forja devolviendo un indicador de adaptación para avisar suavemente en UI.
2. Director Estructural y Quality Gate Visual (src/lib/ai/geminiDirector.ts):
   - Usa Gemini 2.5 Flash-Lite (configurable vía env, temperature 0.25, salida JSON estricta, thinking desactivado) únicamente como traductor estructural conciso (45-75 palabras en inglés por slot) combinando canon, mini-formulario y 5 arquetipos mutuamente excluyentes.
   - Implementa la Fase B del Quality Gate en una única llamada multimodal por lote con las 5 imágenes redimensionadas a 384x384 validando orden estricto izquierda-derecha de las iniciales, ausencia de animales/3D/texto extra y coherencia de remate.
3. Cliente Recraft V4/V3 desacoplado (src/lib/ai/recraftV4Client.ts):
   - Generación inicial con model: "recraftv4_styles", raster 1K (1024x1024), style_match: "precise", style_id resuelto desde DB/env, response_format: "b64_json", controls bicromáticos (#000000 sobre #FFFFFF). Prohibido enviar style curado, negative_prompt o text_layout a modelos V4.
   - Si RECRAFT_API_KEY falta o Recraft falla, devolver HTTP 502 limpio sin consumir cuota gratuita ni devolver placeholders silenciosos.
   - Disparar las 5 peticiones en dos micro-ráfagas (0 ms y 250 ms) para respetar 5 req/s.
   - Persistir inmediatamente los rasters maestros aprobados en almacenamiento privado (sin depender de las URLs efímeras de 24h de Recraft).
4. Quality Gate Fase A (sharp) + Reintento Selectivo:
   - Binariza a 1 bit para validar cobertura de tinta (6%-32%), margen perimetral limpio de 24 px y máximo 14 componentes conectados.
   - Reintenta en paralelo solo los slots rechazados con un tope estricto de 1 reintento por slot.
5. Streaming SSE + Respaldo Redis (src/app/api/forge/sessions/route.ts y [jobId]/route.ts):
   - Runtime Node.js (nunca edge). Emite eventos SSE (compiling -> forging -> auditing -> retrying -> watermarking -> completed) persistiendo cada transición en Upstash Redis (forge:job:<jobId>, TTL 600s) para reconexión por polling en Safari iOS / WebViews.
   - Incluye caché semántica determinista en Redis cuando la nota libre está vacía y control de cuotas graduadas.
6. Refinamiento "Ajustar este hierro" (src/app/api/forge/refine/route.ts):
   - Grosor/sobriedad vía POST /v1/images/imageToImage (recraftv4_1 o recraftv3 configurable por env, strength 0.32-0.42, zdr: true).
   - Remates vía POST /v1/images/inpaint sobre recraftv3 con máscara binaria estricta 0/255 generada en servidor con sharp y v3_inpaint_style_id.
   - Variantes cercanas vía POST /v1/images/variateImage.
   - Tope de 1 ajuste gratuito por sesión controlado por Upstash Redis.
7. Blindaje estricto Plan 0 €:
   - Ningún endpoint de generación, preview o story devuelve SVG ni <path>. Solo PNG/WebP rasterizado con marca de agua (720x720) y tarjeta Story 9:16 (1080x1920) vía sharp.
   - Mantén compatibilidad controlada o puente limpio desde /api/generate y /api/preview si el wizard existente aún los referencia durante la transición, retirando opentype.js + paper.js del motor principal de servidor.

Si necesitas cambios en contratos o Prisma, repórtalo como BLOCKED_BY_CONTRACT hacia forge-architect. CERO comentarios en el código. Cierra siempre con HANDOFF_REPORT.`
}

export default definition