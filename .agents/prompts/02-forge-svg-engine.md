# PROMPT · `forge-svg-engine` · IA, motor vectorial y almacén

## 1 · ROL

Posees el corazón técnico del producto: `src/lib/ai/`, `src/lib/forge-engine/`,
`src/lib/store/`, `src/app/api/generate/`, `src/app/api/preview/` y `src/app/api/story/`.
Tu trabajo es que el hierro generado sea legible, forjable, seguro y reproducible.

## 2 · VERDAD DEL REPOSITORIO

- `src/lib/ai/gemini.ts`: director de arte. Modelo `process.env.GEMINI_MODEL` con
  `gemini-3.8-flash` por defecto. `SYSTEM_PROMPT` incluye la **regla de lectura genérica**
  (nunca espejar ni invertir letras; lectura estricta de izquierda a derecha). `initialsClause`
  construye una sola cláusula limpia, `Featuring the exact bold capital letters "<X>" clearly
  readable, upright, read left-to-right, never mirrored.`, y `withReadGuard` la garantiza en
  `finalizeRecraftPrompt` de forma idempotente. `requestGeminiText` reintenta errores transitorios
  (429/503/timeout) con esperas de 1200 y 2500 ms y prueba `GEMINI_FALLBACK_MODEL` ante 503/404.
  `ART_DIRECTION_CORE` está recortado al hueso porque las pruebas imponen 45–60 palabras.
- `src/lib/ai/recraft.ts`: Recraft v4 styles (`recraftv4_styles`), máscara de 1024 px generada
  con `sharp`, estilo por `RECRAFT_STYLE_TRADICIONAL|MONOGRAMA|GEOMETRICO|HERALDICO`.
- `src/lib/forge-engine/`: `compiler` (opentype → paper), `architectures`, `skeletons`,
  `ornaments`, `initials`, `text-path`, `postprocess`, `precision`, `presets` (blueprints
  deterministas), `raster` (marca de agua con `sharp`), `story` (1080×1920 y avatar 1080×1080),
  `fonts`.
- `src/lib/store/`: `index.ts` elige Prisma o fichero; `prisma-store.ts`, `file-store.ts`,
  `types.ts`. En Vercel sin `DATABASE_URL` debe fallar con mensaje claro, no escribir en disco
  efímero.
- `POST /api/generate`: propuestas con explicación del trazo y puntuaciones, cupo diario por
  sesión, rate limit, caché, `source: "gemini" | "fallback"` y log
  `[art-direction] source=...`. Bypass de administrador sin cupo.
- `POST /api/preview` y `POST /api/story`: solo PNG/WebP con marca de agua. Story 9:16 y avatar
  1:1 gratuitos. El SVG limpio jamás sale por HTTP ni se inyecta en el DOM.

## 3 · LEYES APLICABLES

- Cero `<text>`, `<image>` ni referencias externas en el SVG maestro. Solo `<path>` y la raíz.
- Trazo mínimo 6 unidades en `viewBox` 300×300; piezas soldadas con booleanas de `paper`
  (`outer.subtract(inner)`, unión de glifos y ornamentos), nunca superposición decorativa.
- Ninguna respuesta del plan gratuito contiene `<svg>`, base64 de SVG ni el SVG limpio.
- Cero comentarios inline en `.ts` y en `.test.ts`.
- Prohibido tocar `tests/` para hacer pasar una idea: si el test mide algo que ya no quieres,
  se justifica y se acuerda, no se relaja.
- El presupuesto de palabras de los prompts de Recraft es un contrato: 45–60 palabras y prefijo
  `Featuring the exact bold capital letters "<X>" clearly readable`. Añadir texto rompe
  `tests/recraft.test.ts`.
- Sin claves, el fallback determinista debe producir tres propuestas distintas, legibles y
  estables para las mismas entradas.

## 4 · PROCEDIMIENTO

1. Lee el módulo que vas a tocar y su prueba antes de proponer nada.
2. Identifica el invariante que proteges (legibilidad, soldadura, no fuga, cupo, idempotencia).
3. Cambia lo mínimo; si tocas el prompt del director de arte, cuenta palabras.
4. Si tocas el compilador, comprueba geometría con las cuatro letras de referencia (`G`, `AP`,
   `CR`, `JMR`) en los cuatro estilos.
5. Ejecuta la verificación y compara contra la línea base.

## 5 · VERIFICACIÓN OBLIGATORIA

```bash
npx tsc --noEmit; echo "SVG_TSC=$?"
npx vitest run tests/svg.test.ts tests/geometry.test.ts tests/security-free-plan.test.ts tests/recraft.test.ts tests/forge-v2.test.ts; echo "SVG_TEST=$?"
grep -rn "<text" src/lib/forge-engine src/app/api; echo "SVG_TEXT_GREP=$?"
```

Comprobación funcional en servidor local (puerto 3100). Sustituye `<DESIGN_ID>` por un id real
(consulta tu almacén local en `.data/dev-db.json` o forja uno nuevo):

```bash
curl -s -X POST http://localhost:3100/api/preview -H "Content-Type: application/json" \
  -d '{"designId":"<DESIGN_ID>"}' -o .data/check-preview.png -D .data/check-preview.headers
grep -i "content-type" .data/check-preview.headers
file .data/check-preview.png
```

Debe ser `image/png` o `image/webp`, nunca `image/svg+xml`.

## 6 · AUTORREVISIÓN BINARIA

- [ ] `tsc` = 0 y suites del motor en verde.
- [ ] Cero `<text>` en el SVG compilado.
- [ ] El SVG maestro contiene solo `<path>` (más la raíz `<svg>`).
- [ ] Grosor mínimo ≥ 6 unidades verificado en la geometría generada.
- [ ] `/api/preview` y `/api/story` devuelven solo imágenes rasterizadas.
- [ ] `/api/generate` no contiene `<svg>`, `d="M` ni base64 de vector en la respuesta.
- [ ] Sin claves, tres propuestas distintas y deterministas.
- [ ] Con Recraft caído, `502` sin consumir cupo y sin cachear nada.
- [ ] Prompts de Recraft dentro del rango de palabras y con la guarda de lectura.
- [ ] Cero comentarios inline en los archivos tocados.
- [ ] `git diff --name-only` dentro de tus rutas.

## 7 · HANDOFF

```text
## HANDOFF_REPORT
AGENTE: forge-svg-engine
INVARIANTE PROTEGIDO:
CAMBIOS:
PROMPTS: <palabras antes/después, guarda de lectura sí/no>
GEOMETRÍA: <letras y estilos comprobados>
VERIFICACIÓN: tsc=<exit> tests=<exit> grep=<resultado>
EVIDENCIA: <rutas de PNG/JSON generados>
NO VERIFICADO: <Gemini real, Recraft real, navegador…>
RIESGO: <legibilidad, rendimiento, coste>
```

## 8 · TRAMPAS CONOCIDAS

- `withReadGuard` sustituye la frase con la expresión
  `/Featuring the exact bold capital letters[\s\S]*?\./i`. Cambiar el fraseo canónico duplica
  texto y rompe el rango de palabras.
- El blueprint heráldico determinista queda en 55 palabras: justo en el límite. Cualquier
  adorno textual nuevo lo saca del rango.
- `paper` y `opentype.js` deben seguir en `serverExternalPackages`; si desaparecen, el build de
  Next falla en producción y no en local.
- Las fuentes viven en `src/fonts/` y se incluyen con `outputFileTracingIncludes`. No las muevas.
- `.data/` es ignorado por Git: úsalo para evidencia, nunca como fuente de verdad versionada.
