# MI HIERRO V3 · Sprint Board

Orquestador: `forge-director`. Especificación única de verdad: prompt de evolución V3 del 2 dic 2026. Última actualización: 4 dic 2026 (refinamiento de dirección artística y elegancia clásica en `taurineCanon.ts` y `geminiDirector.ts`).

## Línea base

| Hecho | Valor |
| --- | --- |
| Rama / HEAD | `master` / `a486be8` |
| `npx tsc --noEmit` | `0` |
| `npx vitest run` | `0` · 33 archivos · 299 pruebas |
| `npm run build` | `0` |
| Estado | V1 aprobada y verde; V3 se añade en paralelo sin romperla |

Decisión de integración: los flujos V3 viven en módulos y rutas nuevas (`src/types/forgeV3.ts`, `src/lib/ai/*`, `src/lib/forge/*`, `src/app/api/forge/*`) y en una UI nueva (`src/components/forge/v3/`). La ruta V1 `/api/generate`, su motor `forge-engine` y el wizard V1 (`?motor=clasico`) siguen intactos. Ningún endpoint V3 gratuito compila, almacena ni devuelve SVG.

## Programa

| Sprint | Objetivo | Compuertas | Estado |
| --- | --- | --- | --- |
| 1 | Motor Recraft V4 híbrido, canon taurino, mini-formulario y SSE | G1–G5 | **Cerrado** con G1–G4 |
| 2 | Vectorización post-pago, similitud visual y checkout Stripe/Bizum | G1–G5 | No iniciado |
| 3 | Dirección de arte, PreviewCanvas 2.0, `/admin` 2.0 y auditoría | G1–G5 | No iniciado |

## Sprint 1 · Motor V4, canon, mini-formulario y SSE

Estado: **cerrado** (2 dic 2026). G1, G2, G3 y G4 verdes con evidencia de código de salida y recorrido real de navegador. G5 queda pendiente únicamente en su parte de autorrevisión y commit atómico, que no se ejecutó porque no se autorizó commit.

### 1.1 Contratos y Prisma · `forge-architect` · G1

Estado: completado. `prisma generate=0`, `prisma validate=0` con URL simulada, `tsc=0`, `build=0`.

- `src/types/forgeV3.ts`: 6 controles tácticos, nota de 140 caracteres, 5 arquetipos excluyentes, 7 estructuras, 5 remates, eventos SSE, Quality Gate dual, acciones de refinamiento, contexto de job y propuestas sin SVG.
- `prisma/schema.prisma`: `RecraftStyle`, campos V3 en `Design`, `ForgeJob`, `ForgeRender`, `AiTelemetry` y `SystemSwitch` (Kill Switch).
- Criterios: `tsc` y build en `0`; cero comentarios; sin dependencias nuevas en este paso.

### 1.2 Canon y saneador · `forge-svg-engine` · G2

Estado: completado. 10 pruebas en `tests/forge-v3-canon.test.ts`.

- `src/lib/ai/taurineCanon.ts`: directivas, 7 estructuras, 5 remates, 4 matices de perfil, diccionario ES→EN y umbrales exactos (`minStrokeRatio 0.045`, `maxStrokeRatio 0.095`, claridad por uso, varianza 1.6, tinta 0.06–0.32, 14 componentes, margen 0.12).
- `src/lib/ai/sanitizeBlacksmithNote.ts`: 140 caracteres, anti-injection, conversión de peticiones figurativas y `adapted`.
- Criterios: todo el canon pasa Zod; la lista negra bloquea animales, cuernos, western, 3D, degradados y texto extra.

### 1.3 Director Gemini y cliente Recraft · `forge-svg-engine` · G2

Estado: completado. 14 pruebas en `tests/forge-v3-director.test.ts` y `tests/forge-v3-recraft.test.ts`.

- `src/lib/ai/geminiDirector.ts`: `gemini-2.5-flash-lite`, temperatura 0.25, JSON, sin thinking, 5 prompts de 45–75 palabras.
- `src/lib/ai/recraftV4Client.ts`: raster 1K, `recraftv4_styles`, `style_match: "precise"`, controles bicromáticos, oleadas 3+2, HTTPS 502 sin cuota, persistencia inmediata del raster y cero parámetros V3 en V4. `RECRAFT_API_BASE_URL` permite apuntar a un stub local de QA sin tocar la API de pago.
- Criterios: mocks demuestran la matriz de compatibilidad y que un fallo no consume cuota.

### 1.4 Quality Gate, SSE, refinamiento, caché y telemetría · `forge-svg-engine` · G2 + G3

Estado: completado (backend y pruebas). 27 pruebas nuevas en cinco suites, ampliadas a 28 con el hotfix. G1, G2 y G3 verdes.

- `qualityGate.ts` (Fase A `sharp`, Fase B visión en lote), reintento selectivo de 1 intento por slot, job store Upstash TTL 600 s, `POST /api/forge/sessions` SSE, `GET /api/forge/sessions/[jobId]` y preview 720×720.
- `src/lib/ai/inpaintMaskGenerator.ts`: máscara PNG en escala de grises, valores exclusivamente 0/255, del tamaño exacto del maestro cuadrado (1024 por defecto). Franja superior `[0, 0.28)` o inferior `[0.72, 1]`; el bloque central de iniciales queda siempre a 0. `inpaintBandForAction` manda `REMOVE_FINIAL` a la franja inferior cuando el remate vigente es `ESPUELA` o `ANCLA`.
- `src/lib/ai/recraftRefineClient.ts`: `THICKER/THINNER/CLEANER` → `/v1/images/imageToImage`; `ADD_CROWN/ADD_CROSS/REMOVE_FINIAL` → `/v1/images/inpaint` exclusivamente con `recraftv3`, `RECRAFT_STYLE_V3_*` y `negative_prompt`; `VARIATE` → `/v1/images/variateImage` solo con imagen, `n: 1`, `response_format: b64_json` y `zdr: true`.
- **Hotfix de aislamiento V4 (2 dic 2026, tarde):** `imageToImage` con modelo V4/V4.1 (`RECRAFT_REFINE_MODEL`, por defecto `recraftv4_1`) envía solo `model`, `image`, `prompt`, `strength` 0.32–0.42, `controls` bicromáticos y `zdr: true`. Ni `style_id` ni `style_match`. Solo si el modelo configurado es exactamente `recraftv3` se añaden `style_id` de `RECRAFT_STYLE_V3_*` y `negative_prompt`. Cubierto por dos pruebas específicas en `tests/forge-v3-refine.test.ts`.
- `POST /api/forge/refine`: Zod estricto, pertenencia `renderId`↔`jobId`, job `COMPLETED`, contexto de sesión vigente, 502 sin clave o sin style V3 antes de consumir cupo, tope de **1 ajuste gratuito por sesión** en Upstash con fallback en memoria y devolución del cupo si Recraft falla. Responde JSON `{ renderId, previewUrl, action, remaining }`; el PNG 720 con marca de agua se sirve por `/api/forge/preview/[renderId]`. Cero SVG, cero base64 en la respuesta.
- `GET /api/forge/story/[renderId]`: tarjeta 1080×1920 compuesta en servidor con `sharp`, fondo carbón degradado, hierro rasterizado con su marca de agua, firma MI HIERRO, dominio y línea legal. Devuelve solo `image/png`.
- `src/lib/forge/semanticCache.ts`: clave `sha256` determinista de iniciales + escuela + arquitectura + remate + grosor + perfil, únicamente si `blacksmithNote` está vacía; TTL 604 800 s con fallback en memoria; la segunda forja idéntica emite `cached: true` sin volver a Recraft.
- `src/lib/forge/refineQuota.ts`: contador `INCR`/`EXPIRE NX` por `jobId` con liberación explícita en fallo.
- `src/lib/forge/forgePersistence.ts`: Kill Switch `SystemSwitch` (`forge.kill_switch`) con respaldo `FORGE_KILL_SWITCH`, upsert de `ForgeJob`, telemetría `AiTelemetry` con coste EUR estimado (imágenes × 0,0225 € + auditoría Gemini), reintentos y rechazos del Quality Gate. Sin `DATABASE_URL` degrada a no-op sin lanzar.
- **Corrección estructural (2 dic 2026):** jobs, renders, contexto, caché semántica y cupo de refinamiento usan almacenes anclados en `globalThis`. Next crea una instancia de módulo por ruta, así que un `Map` local era invisible para `/api/forge/preview` y `/api/forge/refine` cuando Upstash no respondía; esto provocaba 404 intermitentes de láminas y ajustes. Ahora el fallback en memoria es compartido por proceso.
- Criterios: eventos reales persistidos; respuesta gratuita sin `<svg>`, `<path>` ni base64; 502 sin descuento; acción enrutada al endpoint y modelo correctos; máscara de inpaint binaria y alineada.

### 1.5 Wizard V3 y ritual La Fragua · `forge-ui-artisan` · G4

Estado: completado. Interfaz montada en `/forjar`; el wizard V1 queda accesible en `/forjar?motor=clasico` sin cambios.

- Estética: se mantiene la paleta editorial clara de V1 en el wizard para no romper la coherencia con las landings aprobadas; el contraste carbón `#0C0B0A` + bronce `#C89B63` se reserva al ritual de espera. Decisión tomada dentro de la opción que dejaba el encargo.
- Sin dependencias nuevas: `sonner` ya estaba instalado. El acordeón es un `<details>/<summary>` nativo (accesible por teclado y lector de pantalla) en lugar de Radix; la animación usa CSS y Canvas 2D, sin GSAP. No se instalaron `ogl`, `pdf-lib`, `svgo` ni `@neplex/vectorizer`.
- `StepProfile` → `V3StepProfile`: 4 perfiles (`GANADERIA_BRAVA`, `YEGUADA_PRE`, `NOVILLERO`, `PARTICULAR`) y 5 chips de destino (`FORJA_FISICA`, `JOYERIA_SELLO`, `MARROQUINERIA`, `BORDADO_CAPOTE`, `DIGITAL`).
- `StepStyle` → `V3StepStyle`: 4 escuelas visibles y acordeón **Ajuste del Maestro** con 5 arquitecturas con diagrama de trazo fino propio, 6 remates (`AUTO`, `NONE`, `CORONA`, `CRUZ`, `ESPUELA`, `ANCLA`), 3 caracteres de trazo (`FINO`, `EQUILIBRADO`, `ROBUSTO`) y nota de 140 caracteres con contador en vivo.
- `La Fragua` (`ForgeRitual`): overlay carbón, compás geométrico en bronce, 5 barras de temple que solo animan `opacity`, máximo 24 brasas en Canvas 2D y respeto a `prefers-reduced-motion` (frame estático). Etapas en español derivadas de los eventos reales.
- SSE real contra `POST /api/forge/sessions` con parser de frames `event:`/`data:` y reconexión por polling a `GET /api/forge/sessions/[jobId]` si el stream se corta; botón **Detener** con `AbortController`; errores 400/429/502/503 traducidos a mensajes en español.
- `StepWorld` → `V3StepWorld`: muestra las 5 propuestas exclusivamente con `previewUrl` raster, etiqueta de arquetipo en español, explicación breve, cuota de forjabilidad, visor grande del seleccionado y controles **Ajustar este hierro** (7 acciones) con contador `remaining` y deshabilitado al llegar a 0.
- Story 9:16 enlazada a `GET /api/forge/story/[renderId]` como descarga directa; avisos legales de diseño gráfico, RD 787/2023, RUCTL, OEPM, EUIPO y OMPI visibles en el visor.
- Aviso `toast` cuando el saneador adapta la nota (`adaptedNote`).
- Criterios: recorrido real 390×844 y 1440×900 sin errores de consola ni de red; sin scroll horizontal; ningún `<svg>` de hierro en el DOM ni en las respuestas.

### Cierre Sprint 1 · G5

Estado: **pendiente solo en autorrevisión y commit**. No se ejecutó `code-reviewer` ni `git-curator` ni se creó commit porque la sesión no lo autorizó. El sprint funcional se cierra con G1–G4 verdes.

## Sprint 2 · Vectorización, similitud y pagos

Estado: **S2.1 completado** con G1, G2 y G3 verdes. S2.2 y S2.3 pendientes.

### S2.1 · Vectorización industrial post-pago y raster maestro

Estado: **completado**. Solo backend; no se tocó Stripe, StepDelivery, pgvector ni Modal, y no se ejecutó G4 por estar fuera del encargo.

- Dependencias: `svgo@4.1.0`, `pdf-lib@1.17.1` y `@neplex/vectorizer@0.1.0`; `@neplex/vectorizer` añadido a `serverExternalPackages`. Sin Puppeteer ni Chromium.
- `src/lib/storage/masterStore.ts`: driver S3/R2 compatible con firma SigV4 propia (`MASTER_STORE_ENDPOINT`, `MASTER_STORE_BUCKET`, `MASTER_STORE_REGION`, `MASTER_STORE_ACCESS_KEY_ID`, `MASTER_STORE_SECRET_ACCESS_KEY`) y fallback local en `.data/masters` (`MASTER_STORE_LOCAL_DIR`). Claves normalizadas `masters/<renderId>.png`, sin traversal. En Vercel sin S3 declara el almacén no disponible y la sesión omite la persistencia; nunca rompe la forja.
- `src/lib/vector/industrialPipeline.ts`: `sharp` → escala de grises → umbral Otsu → binarización → bounding box → recentrado 1024×1024 con margen blanco del 10 %. Primario `POST /v1/images/vectorize` con `version: "v1_pro"`, `shape_stacking: "cut_out"` y `response_format: "b64_json"`; fallback `@neplex/vectorizer` (`ColorMode.Binary`, `Hierarchical.Cutout`, `PathSimplifyMode.Spline`). Saneamiento con `svgo`: elimina rellenos blancos, unifica `#000000` en el grupo raíz, normaliza `viewBox="0 0 1000 1000"`, cierra cada subtrazado con `Z` y redondea a 2 decimales. Genera variante marfil `#F2E9DA` y PNG 4096×4096 transparente a 300 DPI desde el SVG limpio.
- `src/lib/vector/technicalSheetPdf.ts`: A4 con `pdf-lib`, cotas de 100 mm herradero / 60 mm cuero / 14 mm sello, Índice de Forjabilidad 0–100 con barra, aviso de validación con herrero y marco RD 787/2023 + RUCTL/OEPM/EUIPO/OMPI.
- `src/lib/vector/dxfExporter.ts`: muestreo con `svg-path-commander`, matrices de transformación compuestas (incluida la del grupo raíz), polilíneas cerradas `LWPOLYLINE`, `$INSUNITS=4` y escala física de 100 mm para 1000 unidades.
- `src/lib/stripe/zip.ts`: añade `mi-hierro-vector-negro.svg`, `mi-hierro-vector-marfil.svg`, `mi-hierro-4096-transparente.png`, `ficha-tecnica-herrero.pdf` y `mi-hierro-corte-laser.dxf`; conserva los archivos V1, los nombres y la firma de `buildDeliveryZip`. La ruta HMAC y la caducidad de 72 h quedan intactas.
- `src/app/api/forge/sessions/route.ts`: persiste el PNG maestro por `renderId` de forma best-effort cuando el almacén está disponible, sin bloquear el SSE.
- `.env.example` documenta las variables del almacén; `/descarga/[token]` enumera el contenido industrial del ZIP.
- Pruebas nuevas: `tests/s2-master-store.test.ts` (5), `tests/s2-industrial-pipeline.test.ts` (7) y `tests/s2-delivery-artifacts.test.ts` (5): 17 pruebas que cubren S3 firmado y fallback local, Recraft Pro con mocks, activación del fallback neplex por ausencia de clave, error 503 y SVG sin contornos, saneamiento svgo, PDF válido, DXF con `LWPOLYLINE` + `INSUNITS=4`, los cinco artefactos del ZIP y la auditoría de que ninguna ruta gratuita importa el pipeline.
- Pendiente para S2.2: enlazar el pedido pagado con el `renderId` y leer `readMasterPng(renderId)` al empaquetar; sin esa unión el maestro persiste pero la entrega V3 aún no lo consulta.

### S2.2 · Stripe, StepDelivery y Bizum

Estado: pendiente.

- Stripe `2026-05-27.dahlia` con Bizum, SKUs 9,99 / 19,90 / 24,90 y upsell 49–99 €.
- Enlazar `Order`/StepDelivery con el `renderId` de la propuesta elegida y usar `readMasterPng(renderId)` como fuente del maestro.

### S2.3 · Similitud visual

Estado: pendiente.

- Neon `pgvector`, `CatalogBrand`, HNSW coseno, DINOv2-small en Modal, reranking 55/25/20, semáforo 0.58/0.74, informe 19,90 €.

Compuertas del Sprint 2: G1–G5.

## Sprint 3 · Arte, PreviewCanvas 2.0, /admin 2.0 y auditoría

Estado: no iniciado. `PreviewCanvas 2.0` y `ogl` pertenecen a este sprint.

- GSAP + ScrollTrigger + DrawSVG, `motion/react`, Lenis solo puntero fino, Radix, RHF.
- PreviewCanvas con papel, cuero, bordado, acero pavonado y acero incandescente; `ogl` dinámico y degradación a Canvas 2D.
- `/admin` con gestor de `style_id`, telemetría/márgenes, Kill Switch, catálogo legal e informes.
- Suite Vitest ampliada y auditoría final.
- Compuertas G1–G5.

## Registro de ejecución · 2 dic 2026

- **G1:** `npx tsc --noEmit` → `0`; `npm run build` → `0`. Incluye `/forjar` con el wizard V3 y las rutas `/api/forge/refine` y `/api/forge/story/[renderId]`.
- **G2:** `npx vitest run` → `0` · **28 archivos · 218 pruebas** (152 de V1 intactas + 38 V3 previas + 27 del bloque 1.4 + 1 del hotfix de aislamiento V4).
- **G3:** `<svg`/`<path`/`image/svg+xml`/`<text`/`dangerouslySetInnerHTML` en `src/app/api/forge`, `src/lib/forge`, `src/lib/ai/inpaintMaskGenerator.ts`, `src/lib/ai/recraftRefineClient.ts`, `src/lib/ai/recraftV4Client.ts` y `src/types/forgeV3.ts` → sin coincidencias. En la UI V3, `image/svg+xml`, `dangerouslySetInnerHTML` y `<text>` → sin coincidencias. Los únicos `<svg>`/`<path>` del cliente son los 6 diagramas estáticos de `ArchitectureGlyph.tsx`, sin iniciales ni texto: son cromo de interfaz solicitado por la especificación, no hierros generados. Comentarios en producción → sin coincidencias. Secretos → sin coincidencias. En navegador: todas las respuestas de `/api/forge/preview/*` son `image/png`, la magic number es `89504e470d0a1a0a`, el visor es un `<img>` con 0 `<svg>` internos y la Story descargada es PNG 1080×1920.
- **G4:** ejecutada en Chromium real (Chrome instalado, conducido con Playwright; `browser-use` no está instalado en la máquina). Backend de QA: `scripts/recraft-stub.mjs` + `RECRAFT_API_BASE_URL=http://127.0.0.1:4010/v1`, sin Gemini y sin base de datos, para no consumir API de pago. Resultado en `390×844` y `1440×900`:
  - 0 errores de consola, 0 `pageerror`, 0 peticiones fallidas.
  - Controles contados en DOM: 4 perfiles, 5 destinos, 4 escuelas, 5 arquitecturas, 6 remates, 3 trazos; nota de 50 caracteres; iniciales normalizadas a `JMR`.
  - `POST /api/forge/sessions` → 200; ritual visible con 5 barras y canvas de brasas; 5 propuestas; previews `image/png`.
  - Ajuste `CLEANER` → nuevo render `-u1`, etiqueta `0 gratis` y controles deshabilitados.
  - Story descargada: PNG 1080×1920 (89 744 bytes).
  - Sin scroll horizontal y aviso legal visible.
  - Evidencia: `artifacts/g4/mobile-390x844*.png`, `artifacts/g4/desktop-1440x900*.png` y `artifacts/g4/report.json`.
- **G5:** no ejecutada. Sin commit.

Archivos nuevos del Sprint 1 (acumulado): `src/types/forgeV3.ts`, `src/types/taurineCanon.ts`, `src/lib/ai/taurineCanon.ts`, `src/lib/ai/sanitizeBlacksmithNote.ts`, `src/lib/ai/geminiDirector.ts`, `src/lib/ai/recraftV4Client.ts`, `src/lib/ai/qualityGate.ts`, `src/lib/ai/inpaintMaskGenerator.ts`, `src/lib/ai/recraftRefineClient.ts`, `src/lib/forge/*`, `src/app/api/forge/**`, `src/components/forge/v3/**`, `scripts/recraft-stub.mjs`, `scripts/g4-walkthrough.mjs`, nueve suites `tests/forge-v3-*.test.ts` y `tests/forge-v3-persistence.test.ts`.

Modificados del Sprint 1: `src/app/(app)/forjar/page.tsx` (monta V3 y conserva `?motor=clasico`), `src/lib/forge-engine/raster.ts` (`renderBrandSignature`), `prisma/schema.prisma`, `.env.example`, `.agents/state/SPRINT_BOARD.md`.

```text
## HANDOFF_REPORT
AGENTE: forge-director + forge-svg-engine / forge-ui-artisan
SPRINT: 1 (cerrado)
ESTADO: cerrado con G1, G2, G3 y G4 verdes; G5 pendiente solo de autorrevisión y commit
RUTAS TOCADAS: src/types/, src/lib/ai/, src/lib/forge/, src/lib/forge-engine/raster.ts, src/app/api/forge/, src/components/forge/v3/, src/app/(app)/forjar/, prisma/schema.prisma, tests/, scripts/, .env.example, .agents/state/SPRINT_BOARD.md
CAMBIOS: hotfix de aislamiento V4 en imageToImage; wizard V3 de 4 pasos con 6 controles; acordeón de ajuste del maestro; ritual La Fragua con SSE, polling, 5 barras y 24 brasas; StepWorld con 5 propuestas raster, 7 ajustes, Story 9:16 y avisos legales; almacenes de fallback anclados en globalThis
CONTRATOS AFECTADOS: V3 aditivo; V1 y `?motor=clasico` intactos; `ImageToImageBody` deja de aceptar `style_match`
COMPUERTAS: G1=0 G2=0/218 G3=sin coincidencias G4=0 en 390x844 y 1440x900 G5=no ejecutada
AUTORREVISIÓN: pendiente de G5
DEUDA ABIERTA: commit atómico, autorrevisión G5, migración real de Prisma, Object Storage del raster maestro, Sprints 2 y 3
SIGUIENTE PASO: ejecutar G5 (code-reviewer + git-curator) y commit atómico; después abrir Sprint 2
```

## Registro de ejecución · S2.1 (2 dic 2026)

- **G1:** `npx tsc --noEmit` → `0`; `npm run build` → `0`. La compilación incluye `/api/descarga/[token]` con `pdf-lib`, `svgo` y el addon nativo de `@neplex/vectorizer` fuera del bundle.
- **G2:** `npx vitest run` → `0` · **31 archivos · 235 pruebas** (218 previas de V1 + V3 intactas + 17 nuevas de S2.1).
- **G3:** `industrialPipeline|dxfExporter|technicalSheetPdf|neplex/vectorizer` en `src/app/api/forge`, `src/app/api/preview`, `src/app/api/story` y `src/app/api/generate` → sin coincidencias. Comentarios en los archivos nuevos/modificados → sin coincidencias. Secretos (`sk-`, `AKIA`, Bearer largos) en `src`, `tests` y `.env.example` → sin coincidencias. La ruta de descarga conserva `verifyDownloadToken` y `no-store`.
- **G4:** no ejecutada: fuera del alcance de S2.1.
- **G5:** no ejecutada. Sin commit.

Archivos nuevos de S2.1: `src/lib/storage/masterStore.ts`, `src/lib/vector/industrialPipeline.ts`, `src/lib/vector/technicalSheetPdf.ts`, `src/lib/vector/dxfExporter.ts`, `tests/s2-master-store.test.ts`, `tests/s2-industrial-pipeline.test.ts`, `tests/s2-delivery-artifacts.test.ts`.

Modificados de S2.1: `src/lib/stripe/zip.ts`, `src/app/api/forge/sessions/route.ts`, `src/app/descarga/[token]/page.tsx`, `next.config.ts`, `package.json`, `package-lock.json`, `.env.example`, `.agents/state/SPRINT_BOARD.md`.

```text
## HANDOFF_REPORT
AGENTE: forge-svg-engine + forge-payments-ops (sesión S2.1)
SPRINT: 2 · S2.1
ESTADO: completado y detenido antes de S2.2
RUTAS TOCADAS: src/lib/storage/, src/lib/vector/, src/lib/stripe/zip.ts, src/app/api/forge/sessions/route.ts, src/app/descarga/[token]/page.tsx, next.config.ts, .env.example, tests/s2-*.test.ts, .agents/state/SPRINT_BOARD.md
CAMBIOS: raster maestro privado con S3/R2 SigV4 y fallback local; preacondicionamiento sharp/Otsu/bbox/recentrado 1024 con margen 10%; Recraft Vectorizer Pro v1_pro+cut_out con fallback neplex Binary/Cutout/Spline; saneamiento svgo sin fondo blanco, fill #000000, viewBox 1000, Z y 2 decimales; marfil #F2E9DA; PNG 4096 transparente 300 DPI; PDF A4 con cotas 100/60/14 mm, índice y RD 787/2023; DXF LWPOLYLINE INSUNITS=4; ZIP con los cinco artefactos y HMAC/caducidad intactos
CONTRATOS AFECTADOS: buildDeliveryZip mantiene firma y nombres previos y añade cinco archivos; DesignRecord intacto; ninguna ruta gratuita importa el pipeline vectorial
COMPUERTAS: G1=0 G2=0/31 archivos/235 pruebas G3=sin coincidencias G4=no ejecutada G5=no ejecutada
AUTORREVISIÓN: pendiente de G5
DEUDA PARA S2.2: unir Order/StepDelivery con renderId y leer readMasterPng(renderId); configurar MASTER_STORE_* en Vercel porque sin S3 no hay persistencia serverless; probar el ZIP industrial contra Stripe real y webhook
SIGUIENTE PASO: S2.2 Stripe/StepDelivery; pgvector y Modal quedan para S2.3
```

## Hotfix de calibración visual y de prompts · 2 dic 2026

Estado: **cerrado** con G1, G2 y G3 verdes. No se tocó S2.2, Stripe, StepDelivery, pgvector ni Modal, y no se ejecutó G4 por no estar solicitada. Segunda pasada de calibración (misma fecha): presupuesto 20–35 palabras, Gate A al 38 %, Gate B anti-logo y referencias de estilo limpias con tope de 5. El problema corregido era visual y de dirección: los hierros salían como escudos genéricos de estilo e-sports, con letras sans-serif y degradado dorado, en lugar de monogramas de serifa forjada en tinta negra plana.

### Prompts y canon

- `src/types/forgeV3.ts` y `src/lib/ai/taurineCanon.ts`: los 5 arquetipos y las 7 estructuras anteriores (`ARQ_MONOLITO_CORONADO`, `ARQ_ESCUDO_ANCLA_TRAZO`, `ESCUDO_TRAZO`, etc.) se sustituyen por cinco familias históricas y cinco estructuras equivalentes: `ARQ_ASTA_COMPARTIDA` (eje vertical común con remates acampanados), `ARQ_MONOGRAMA_ENLAZADO` (letras entrelazadas con serifa abierta, sin marco), `ARQ_CORONA_GANADERA` (monograma soldado con corona fina), `ARQ_ARCO_FORJA` (arco superior simple o asa herrada) y `ARQ_SELLO_ANCLA` (base de ancla o espuela, marco fino solo en escuela heráldica o geométrica). Desaparece el vocabulario de escudo, monolito y aro solar del canon y del contrato.
- `resolveFinial` mantiene `AUTO` por arquetipo: la familia coronada resuelve a `CORONA`; el resto a `NONE`. Los perfiles actualizan su estructura preferida (brava → corona ganadera; PRE → arco de forja; novillero → asta compartida; particular → monograma enlazado).
- `src/lib/ai/geminiDirector.ts`: los prompts objetivo pasan de 45–75 a **20–35 palabras**, con validador `MIN_PROMPT_WORDS=20` y `MAX_PROMPT_WORDS=35`. Toda propuesta de Gemini fuera de rango, o con remate `CORONA` sin la descripción canónica, cae al prompt determinista del canon. `cleanPrompt` sustituye cualquier término de la lista negra y garantiza iniciales y bicromía. Si una familia y un remate no caben juntos, el compositor conserva primero el remate explícito del usuario y después la familia, siempre dentro del rango.
- El system prompt del director incorpora literalmente los cinco requisitos del encargo (`authentic Spanish cattle ranch branding iron (hierro ganadero)`, `classic forged flared-serif capital letters`, `welded into a single continuous wrought-iron mark`, `flat solid black #000000 ink on pure white #FFFFFF background`, `uniform forged bar thickness, generous white margin`) y prohíbe `shield`, `badge`, `crest`, `esports`, `modern logo`, `sans-serif`, `metallic`, `gold`, `3D`, `shadow`, `emblem`, `mascot` y `vector logo`. Esa lista vive en `CANON_PROMPT_BANS` y también actúa como saneador de la salida del modelo.
- El marco fino abierto queda limitado por escuela: `HERALDICO` usa marco heráldico de línea fina y `GEOMETRICO` marco geométrico de línea fina; `TRADICIONAL` y `MONOGRAMA` usan base de ancla o espuela y nunca un escudo macizo. `frameAllowedFor` centraliza la regla.
- `CORONA` se describe siempre como `minimal traditional three-prong Spanish ranch crown with small round ball finials`; la traducción del saneador y el prompt de respaldo usan la misma fórmula y nunca almenas, puntas de rey ni puntas flotantes.
- Nota de encaje: las cinco cláusulas canónicas completas suman 39 palabras por sí solas. Se mantienen literales en el system prompt y en `CANON_DIRECTIVES`; cada prompt de propuesta las comprime para respetar el techo de 35 sin perder los anclajes léxicos (hierro ganadero, serifa forjada, marca soldada de hierro forjado, negro #000000 sobre blanco #FFFFFF, margen blanco generoso) ni las iniciales.

### Quality Gate y referencias de estilo

- `src/lib/ai/qualityGate.ts` (Gate A): `FORGEABILITY_THRESHOLDS.maxInkCoverage` sube a `0.38` y el rechazo se explica como cobertura de tinta por encima del 38 % propia de marcos o escudos pesados. Los diseños entre el 32 % y el 38 % dejan de rechazarse solo por cobertura; siguen sujetos a trazo, margen y componentes.
- Gate B: el JSON de visión incorpora `forgeWelded`, `logoFree` y `crownCanonical`. Cualquiera en `false` rechaza la propuesta aunque el resto pase. La instrucción define `logoFree: false` para estética de logo deportivo/e-sports, badge, crest, escudo macizo, emblema metálico o mascota; `forgeWelded: false` para letras sans-serif sueltas sin uniones de forja; `crownCanonical: false` para picos, almenas, corona de rey o puntas flotantes. Los tres campos son opcionales en `qualityPhaseBSchema` para no romper instantáneas previas.
- `scripts/setup-recraft-styles-v4.mjs`: busca referencias en `scripts/recraft-refs-clean`, luego `scripts/recraft-refs` y por último `assets/style-refs`. Ordena por área de píxel descendente y toma como máximo 5 imágenes por escuela; usa esas 5 tanto para `recraftv4_styles` como para `recraftv3`.

### Vista previa

- `src/lib/forge-engine/raster.ts`: nueva ruta `flatInk` en `renderMaskPreview`. Compone papel marfil editorial `#F6F2EA` opaco, hierro en tinta forjada plana `#141210` y la marca de agua diagonal existente (`watermarkSvg` con superficie clara). No hay degradado, bisel, sombra, desenfoque ni desplazamiento paralelo.
- `src/app/api/forge/preview/[renderId]`: sirve el PNG 720×720 con `flatInk: true`; sigue siendo `image/png`, `no-store` y sin SVG. La Story 9:16 mantiene su tarjeta carbón y su tratamiento propio, fuera del alcance de este hotfix.
- Copy de UI: `V3StepWorld` estrena las cinco explicaciones de familia y `V3StepStyle` rotula la arquitectura como «Sello de un trazo» y la escuela heráldica como marco de línea fina. La arquitectura `ESCUDO_UN_TRAZO` pasa a `SELLO_UN_TRAZO` en tipos, glifo y director, de modo que ningún código de V3 conserva vocabulario de escudo.

### Pruebas y compuertas

- `tests/forge-v3-canon.test.ts`: 5 familias, 5 estructuras, regla de marco por escuela, corona de tres puntas con bolas y umbral de tinta 0.38. `tests/forge-v3-director.test.ts`: rango 20–35 en las cinco familias, anclajes léxicos, ausencia de vocabulario prohibido (incluido `vector logo`), corona canónica, marco solo heráldico/geométrico y caída al canon cuando Gemini se sale del presupuesto. `tests/forge-v3-quality.test.ts`: rechazo de cobertura de escudo superior al 38 % y cuatro casos de Gate B (logo deportivo, letras sin soldadura, corona de almenas y propuesta válida). `tests/forge-v3-sessions.test.ts`: la lámina 720×720 tiene esquina `#F6F2EA`, más de 10 000 píxeles `#141210` y cero píxeles bronce `#C89B63`. Fixtures de refinamiento, caché y persistencia actualizados a los nuevos códigos.
- **G1:** `npx tsc --noEmit` → `0`; `npm run build` → `0`.
- **G2:** `npx vitest run` → `0` · **31 archivos · 245 pruebas** (235 previas + 10 del hotfix).
- **G3:** `<svg`/`<path`/`image/svg+xml`/`dangerouslySetInnerHTML` en `src/app/api/forge` y `src/lib/forge` → sin coincidencias; las únicas cadenas `<svg>` del renderizador son escenas internas de `sharp` en `src/lib/forge-engine/raster.ts`, que nunca se devuelven al navegador (la respuesta probada es PNG con magic number `89504e470d0a1a0a`). Comentarios en producción → sin coincidencias. Secretos → sin coincidencias.
- **G4:** no ejecutada: no fue solicitada; el cambio visual se verificó por píxeles en la prueba de la ruta, no por inspección en navegador. **G5:** no ejecutada. Sin commit.

```text
## HANDOFF_REPORT
AGENTE: forge-svg-engine + forge-ui-artisan (hotfix de calibración)
SPRINT: 2 · hotfix transversal (sin abrir S2.2)
ESTADO: completado y detenido
RUTAS TOCADAS: src/types/forgeV3.ts, src/lib/ai/taurineCanon.ts, src/lib/ai/geminiDirector.ts, src/lib/ai/qualityGate.ts, src/lib/forge-engine/raster.ts, src/app/api/forge/preview/[renderId]/route.ts, src/components/forge/v3/V3StepWorld.tsx, src/components/forge/v3/V3StepStyle.tsx, scripts/setup-recraft-styles-v4.mjs, tests/forge-v3-canon.test.ts, tests/forge-v3-director.test.ts, tests/forge-v3-quality.test.ts, tests/forge-v3-sessions.test.ts, tests/forge-v3-cache.test.ts, tests/forge-v3-persistence.test.ts, tests/forge-v3-refine.test.ts, .agents/state/SPRINT_BOARD.md
CAMBIOS: cinco familias históricas de hierro ganadero en lugar de escudos/monolitos; prompts de 20–35 palabras con anclajes canónicos y lista negra de vocabulario e-sports; corona de tres puntas con remate de bola redonda; marco fino solo heráldico o geométrico; Gate A rechaza cobertura >38 % y Gate B rechaza logo deportivo, letras sin soldadura y coronas de almenas; referencias de estilo desde scripts/recraft-refs-clean con tope de 5; vista previa 720×720 en tinta #141210 sobre papel #F6F2EA sin degradado ni sombra, con marca de agua; copy de UI alineado
CONTRATOS AFECTADOS: se renombran `V3_ARCHETYPES`, `V3_STRUCTURES` y la arquitectura `SELLO_UN_TRAZO` (Prisma los guarda como String, sin migración); `forgeProposalSchema` no cambia; V1 y `?motor=clasico` intactos
COMPUERTAS: G1=0 G2=0/31 archivos/245 pruebas G3=sin fugas, sin comentarios, sin secretos G4=no ejecutada G5=no ejecutada
AUTORREVISIÓN: pendiente de G5
DEUDA ABIERTA: commit atómico, migración real de Prisma, S2.2 Stripe/StepDelivery, Story 9:16 con el mismo criterio de tinta plana si el cliente lo pide, verificación visual en navegador
SIGUIENTE PASO: S2.2 cuando se autorice; antes conviene revisar en 390×844 que las cinco láminas nuevas ya no parezcan escudos
```

## Dirección creativa y agente diseñador · 2 dic 2026

Estado: **cerrado** con G1, G2 y G3 verdes. No se tocó S2.2, Stripe, pgvector ni Modal. El problema corregido era de variedad: las cinco propuestas salían casi idénticas, con las iniciales lado a lado sobre un arco inferior repetido, en lugar de cinco monogramas soldados y distintos.

### Nuevo sub-agente `.agents/hierro-creative-director.ts`

- Director Creativo de Forja y Prompter Profesional, con el mismo formato `AgentDefinition` que los agentes del repositorio y su contrato en `.agents/types/agent-definition.ts`.
- Propiedad explícita en `AGENTS.md`: `src/lib/ai/taurineCanon.ts`, `src/lib/ai/geminiDirector.ts` y `src/lib/ai/sanitizeBlacksmithNote.ts`.
- Checklist obligatorio en su `instructionsPrompt` y en `.agents/prompts/08-hierro-creative-director.md`: fidelidad a la nota del cliente, cinco siluetas estructuralmente distintas y viabilidad física real (forja, joyería, cuero o bordado).

### Canon de soldadura · `src/lib/ai/taurineCanon.ts`

- `WELD_ARCHITECTURES` asocia cada arquetipo a una arquitectura incompatible con las demás: `EJE_COMPARTIDO` (espejo sobre asta común), `COLUMNA_APILADA` (columna vertical con travesaño común), `ENTRELAZADO` (cruce escultórico), `CUSPIDE_CORONADA` (remate solo arriba, base limpia) y `ARCO_INTEGRADO` (arco que nace del remate de una letra). Cada una declara `clauseEn`, `blueprintEs`/`blueprintEn`, `fabricationEn`, `signature` y `clientReasonEs`.
- `SIDE_BY_SIDE_PATTERN` detecta y rechaza «letras lado a lado sobre arco, base o pedestal».
- `styleAnchor()` fija el anclaje compacto de 18–19 palabras y `USE_CASE_FABRICATION` resume la viabilidad por destino.
- `describeInitialsAnatomy()` analiza astas verticales, curvas y diagonales de las iniciales; es la semilla y el respaldo del `anatomyBrief`.
- La lista negra de prompts incorpora `king crown` y `battlements`.

### Director diseñador · `src/lib/ai/geminiDirector.ts`

- Modelo configurable `GEMINI_DIRECTOR_MODEL` con `gemini-2.5-flash` por defecto, temperatura **0.68**, JSON estricto en una sola llamada, sin forzar `thinkingBudget: 0`, y respaldo limpio a `gemini-2.5-flash-lite` y al compositor determinista.
- Presupuesto **28–48 palabras** (`MIN_PROMPT_WORDS=28`, `MAX_PROMPT_WORDS=48`): anclaje de estilo compacto y 20–30 palabras libres para la geometría de soldadura.
- La respuesta JSON añade `anatomyBrief` y, por propuesta, `weldBlueprint`, `fabricationCheck`, `clientReasonEs` y `prompt`. La validación por slot exige firma de arquitectura, presupuesto, corona canónica, campos completos y ausencia del patrón lado a lado o de un segundo arco.
- El fallback determinista compone cinco prompts distintos desde `WELD_ARCHITECTURES`; ya no repite letras adyacentes sobre un arco inferior.
- Telemetría de servidor `[forge-director] model=… gemini=N fallback=M source=…`, sin exponer nada al cliente.
- `DirectorResult` publica `model`, `anatomyBrief`, `geminiProposals` y `fallbackProposals`; `clientReasonEs` viaja al contrato de propuesta (`forgeProposalSchema` y caché semántica, ambos opcionales) y `V3StepWorld` lo muestra en lugar de la explicación genérica cuando existe.

### Pruebas y compuertas

- `tests/forge-v3-director.test.ts` ampliada a 13 pruebas: rango 28–48, temperatura 0.68, modelo configurable, respaldo a flash-lite, descarte por slot de presupuesto/corona/lado a lado, cinco siluetas distintas, un único arco integrado, anatomía de `BR`, remate y destino explícitos, nota saneada y telemetría de resultados.
- `tests/hierro-creative-director.test.ts`: 4 pruebas del sub-agente, su propiedad en `AGENTS.md`, su checklist y su documentación.
- `tests/forge-v3-recraft.test.ts` usa `RecraftPromptInput`, el contrato mínimo que Recraft necesita.
- **G1:** `npx tsc --noEmit` → `0`; `npm run build` → `0`.
- **G2:** `npx vitest run` → `0` · **32 archivos · 252 pruebas** (245 previas + 7 nuevas).
- **G3:** `<svg`/`<path`/`image/svg+xml`/`dangerouslySetInnerHTML` en `src/app/api/forge`, `src/lib/forge`, `taurineCanon.ts` y `geminiDirector.ts` → sin coincidencias; comentarios en los archivos nuevos → sin coincidencias; secretos → sin coincidencias.
- **G4:** no ejecutada: no fue solicitada y el cambio es de dirección de prompts, no de interfaz. **G5:** no ejecutada. Sin commit.

```text
## HANDOFF_REPORT
AGENTE: hierro-creative-director + forge-svg-engine
SPRINT: 2 · sesión de dirección creativa (sin abrir S2.2)
ESTADO: completado y detenido
RUTAS TOCADAS: src/lib/ai/taurineCanon.ts, src/lib/ai/geminiDirector.ts, src/lib/ai/recraftV4Client.ts, src/types/forgeV3.ts, src/lib/forge/semanticCache.ts, src/app/api/forge/sessions/route.ts, src/components/forge/v3/V3StepWorld.tsx, .agents/hierro-creative-director.ts, .agents/types/agent-definition.ts, .agents/prompts/08-hierro-creative-director.md, .agents/prompts/README.md, AGENTS.md, .env.example, tests/forge-v3-director.test.ts, tests/forge-v3-recraft.test.ts, tests/hierro-creative-director.test.ts, .agents/state/SPRINT_BOARD.md
CAMBIOS: cinco arquitecturas de soldadura incompatibles; director con gemini-2.5-flash a 0.68, prompts de 28–48 palabras, anatomyBrief y blueprint/fabrication/clientReason por propuesta; fallback de cinco siluetas distintas; telemetría de modelo y origen; cliente recibe clientReasonEs sin exponer prompts ni SVG
CONTRATOS AFECTADOS: `StructuralPrompt` gana weldBlueprint, fabricationCheck y clientReasonEs; `forgeProposalSchema` y `semanticCacheEntrySchema` los aceptan como opcionales; `generateRecraftV4Batch` acepta `RecraftPromptInput`; V1 y `?motor=clasico` intactos
COMPUERTAS: G1=0 G2=0/32 archivos/252 pruebas G3=sin coincidencias G4=no ejecutada G5=no ejecutada
AUTORREVISIÓN: pendiente de G5
DEUDA ABIERTA: commit atómico; G4 visual de las cinco nuevas siluetas; el marco fino heráldico/geométrico ya no se emite en los prompts deterministas para no romper las cinco siluetas (el canon conserva `frameAllowedFor`); clientReasonEs aún no se persiste en AiTelemetry
SIGUIENTE PASO: revisar en navegador 390×844 las cinco siluetas con iniciales reales; después S2.2 cuando se autorice
```

## Hotfix de llamada a Gemini e identidad por escuela · 2 dic 2026

Estado: **cerrado** con G1, G2 y G3 verdes. No se tocó S2.2, Stripe, StepDelivery, pgvector ni Modal, y no se ejecutó G4 por no estar solicitada. El problema corregido era doble: en ejecución real el director caía siempre al compositor determinista (`model=fallback-deterministic gemini=0 fallback=5 source=fallback`) y las escuelas `HERALDICO` y `MONOGRAMA` producían la misma composición porque la escuela solo cambiaba una frase del system prompt.

### Llamada a Gemini · `src/lib/ai/geminiDirector.ts`

- La clave se lee de `GEMINI_API_KEY`, `GOOGLE_API_KEY` o `GOOGLE_GENERATIVE_AI_API_KEY` mediante `geminiApiKey()`. Sin ninguna clave el log queda en `reason=missing_api_key`.
- `maxOutputTokens: 4096`, `abortSignal` con `AbortSignal.timeout(18000)` y `thinkingConfig: { thinkingBudget: 512 }` en modelos `gemini-2.5` que no son `flash-lite`; `thinkingBudget: 0` en `gemini-2.5-flash-lite`; sin `thinkingConfig` en modelos que no son 2.5. Constantes exportadas `DIRECTOR_MAX_OUTPUT_TOKENS`, `DIRECTOR_TIMEOUT_MS`, `DIRECTOR_THINKING_BUDGET` y `DIRECTOR_LITE_THINKING_BUDGET`.
- `stripMarkdownFence()` limpia vallas ```` ```json ... ``` ```` antes de localizar el objeto y parsear; se mantiene `responseMimeType: "application/json"`.
- Diagnóstico de servidor: `failureReason()` clasifica `timeout`, `http_<status>:<mensaje>`, `sdk_error:<mensaje>`, `empty_response`, `json_parse_error`, `schema_mismatch`. `redactDirectorReason()` elimina claves `AIza...` y valores de `key/token/authorization/bearer` y recorta a 160 caracteres.
- El log pasa a `[forge-director] model=… gemini=N fallback=M source=… rejected=R reason=…`; `rejected` solo aparece si hay huecos y `reason` resume fallos de modelo y rechazos del validador por arquetipo (`forbidden_composition`, `side_by_side`, `word_budget`, `school_signature`, `extra_frame`, `crown_missing`, `duplicate_arch`, `missing`). Nunca imprime la clave.
- El validador post-Gemini acepta prompts de **22–55 palabras** (`MIN_ACCEPTED_PROMPT_WORDS=22`, `MAX_ACCEPTED_PROMPT_WORDS=55`) cuando cumplen seguridad, iniciales, firma de escuela y reglas de remate. El compositor determinista mantiene el presupuesto canónico de **28–48 palabras** (`MIN_PROMPT_WORDS`/`MAX_PROMPT_WORDS`).
- Se bloquea antes del saneador cualquier composición con `solid shield`, `solid filled shield`, `heavy badge`, `esports`, `modern crest`, `spiky crown`, `king crown` o `battlements`.

### Identidad visual por escuela · `src/lib/ai/taurineCanon.ts`

- `SCHOOL_GEOMETRIES` define cinco cláusulas y firmas de validación por escuela, todas soldadas a los mismos cinco arquetipos:
  - `TRADICIONAL`: asta compartida, entrelazado, coronado, arco integrado y columna apilada sobre pie de ancla forjado.
  - `MONOGRAMA`: cinco ligaduras puras sin marco, contorno ni adorno externo; la escultura tipográfica es todo el diseño.
  - `HERALDICO`: monograma espejado dentro de `thin open wire escutcheon contour` nunca macizo; entrelazado flanqueado por volutas simétricas de media corona heráldica; ligadura de casa noble bajo la corona canónica; arco cerrado por `heraldic cartouche outline`; columna rematada en cruz de Calatrava de brazos ensanchados.
  - `GEOMETRICO`: asta compartida dentro de aro circular fino abierto; entrelazado dentro de rombo abierto forjado; coronado geométrico; arco geométrico perfectamente simétrico; columna sobre eje estricto cruzada por una X abierta.
- `HERALDIC_CONTROLLED_VOCABULARY` y `SOLID_COMPOSITION_BANS` formalizan el vocabulario permitido y lo que sigue prohibido. `HERALDICO` es la única escuela que recibe esas dos frases en el system prompt; `MONOGRAMA` prohíbe expresamente contorno, aro, rombo y cartela.
- La corona se refuerza con `no cross` cuando el arquetipo es coronado y el cliente no pidió `CRUZ`; el prompt determinista sigue usando `minimal traditional three-prong Spanish ranch crown with small round ball finials` y nunca almenas ni puntas de rey.

### Quality Gate · `src/lib/ai/qualityGate.ts`

- La instrucción de Fase B distingue el contorno heráldico fino de línea única (aceptable si hay espacio blanco y soldadura) del escudo macizo relleno, el badge pesado, el crest moderno o el logo e-sports. Gate A mantiene el máximo de cobertura de tinta en 0.38 y el trazo fino forjable, así que un contorno abierto no se rechaza por cobertura.

### Pruebas y compuertas

- `tests/forge-v3-director.test.ts` ampliada a 22 pruebas: claves alternativas, `maxOutputTokens`, timeout, `thinkingBudget` 512/0, vallas markdown, aceptación 22–55, diagnóstico `http_400` y `json_parse_error` sin filtrar secretos, `missing_api_key`, bloqueo de escudo macizo/e-sports, cinco composiciones heráldicas distintas y finas, `MONOGRAMA` sin marcos, presupuesto 28–48 en las cuatro escuelas y aceptación de las cinco propuestas heráldicas de Gemini.
- **G1:** `npx tsc --noEmit` → `0`; `npm run build` → `0`.
- **G2:** `npx vitest run` → `0` · **32 archivos · 261 pruebas** (252 previas + 9 nuevas).
- **G3:** comentarios inline en `geminiDirector.ts`, `taurineCanon.ts`, `qualityGate.ts` y la suite del director → sin coincidencias. Patrones de secreto (`sk-`, `AKIA`, `AIza`, clave privada PEM) → sin coincidencias. `<svg`, `<path`, `image/svg+xml` y `dangerouslySetInnerHTML` en los archivos de IA → sin coincidencias. Las únicas apariciones de claves son los nombres de variables de entorno del lector tolerante.
- **G4:** no ejecutada: no fue solicitada y el cambio es de dirección de prompts y diagnóstico de servidor. **G5:** no ejecutada. Sin commit.

```text
## HANDOFF_REPORT
AGENTE: hierro-creative-director + forge-svg-engine (hotfix de Gemini y escuelas)
SPRINT: 2 · hotfix transversal (sin abrir S2.2)
ESTADO: completado y detenido
RUTAS TOCADAS: src/lib/ai/geminiDirector.ts, src/lib/ai/taurineCanon.ts, src/lib/ai/qualityGate.ts, tests/forge-v3-director.test.ts, .agents/state/SPRINT_BOARD.md
CAMBIOS: lectura tolerante de la clave con tres variables; 4096 tokens de salida, thinking 512/0 y timeout de 18 s; limpieza de vallas markdown; diagnóstico reason recortado a 160 caracteres y sin secretos; rejected por arquetipo; aceptación 22–55 palabras; cinco lenguajes de forja por escuela con vocabulario heráldico fino controlado; no cross en el arquetipo coronado; Gate B acepta contorno heráldico fino y sigue rechazando escudos macizos y e-sports
CONTRATOS AFECTADOS: `DirectorResult` intacto; nuevos exports de presupuesto, timeout, thinking y redacción; `SCHOOL_GEOMETRIES`, `HERALDIC_CONTROLLED_VOCABULARY` y `SOLID_COMPOSITION_BANS` aditivos; V1 y `?motor=clasico` intactos
COMPUERTAS: G1=0 G2=0/32 archivos/261 pruebas G3=sin coincidencias G4=no ejecutada G5=no ejecutada
AUTORREVISIÓN: pendiente de G5
DEUDA ABIERTA: commit atómico; verificar con una llamada real a Gemini que el JSON ya no se trunca; G4 visual de las cuatro escuelas en 390×844; el arquetipo `ARQ_SELLO_ANCLA` de `TRADICIONAL` pierde el pie de ancla si Gemini describe una columna sin ancla, porque la firma valida la columna y no el adorno
SIGUIENTE PASO: probar el director con clave real y revisar en navegador las siluetas de HERALDICO y GEOMETRICO; después S2.2 cuando se autorice
```

## Actualización de modelos Gemini y observabilidad de Gate B · 2 dic 2026

Estado: **cerrado** con G1, G2 y G3 verdes. No se tocó S2.2, Stripe, StepDelivery, pgvector ni Modal, y no se ejecutó G4 por no estar solicitada. El motivo era operativo: los modelos `gemini-2.5-*` devuelven 404 en cuentas nuevas, así que el director caía al compositor determinista y el Quality Gate de visión quedaba mudo.

### Director · `src/lib/ai/geminiDirector.ts`

- `DEFAULT_DIRECTOR_MODEL = "gemini-3.8-flash"` y `DIRECTOR_FALLBACK_MODEL = "gemini-3.5-flash-lite"`.
- `directorModels()` resuelve en orden `GEMINI_DIRECTOR_MODEL` → `GEMINI_MODEL` → `DEFAULT_DIRECTOR_MODEL`; si el modelo resuelto es ya el de respaldo no se duplica la llamada.
- La protección de `thinkingConfig` queda intacta: sigue enviándose solo a modelos `gemini-2.5` (512 en flash, 0 en flash-lite) y se omite por completo en `3.x`, que no lo aceptan.

### Quality Gate Fase B · `src/lib/ai/qualityGate.ts`

- `DEFAULT_VISION_MODEL = "gemini-3.5-flash-lite"` y `VISION_FALLBACK_MODEL = "gemini-3.8-flash"`. El modelo ligero se resuelve con `GEMINI_VISION_MODEL` y el respaldo con `GEMINI_MODEL`, sin repetir llamada si ambos coinciden.
- `auditRasterBatchPhaseB()` recorre `[ligero, respaldo]` y solo cae a `null` si ambos fallan; un JSON vacío o no parseable cuenta como fallo del modelo y dispara el respaldo, igual que un error HTTP.
- Observabilidad de servidor con `console.info`: `[forge-gate] gate=B model=<modelo> status=ok passed=0|1`, `... model=<ligero> status=skipped reason=missing_api_key|no_images` y `... model=<ligero>-><respaldo> status=failed reason=<modelo>:<motivo> | ...`.
- `redactGateReason()` elimina claves `AIza...` y valores de `key/token/authorization/bearer` y recorta a `GATE_REASON_MAX_LENGTH = 160`. `gateFailureReason()` clasifica `timeout`, `http_<status>:<mensaje>`, `sdk_error:<mensaje>` y `unknown_error`.
- `thinkingConfig: { thinkingBudget: 0 }` se envía solo a modelos `gemini-2.5`; en `3.x` la petición va sin ese parámetro para no provocar un 400.
- Se conserva la instrucción de Fase B que acepta el contorno heráldico fino de línea única y rechaza escudos macizos, badges, crests y e-sports.

### Configuración y pruebas

- `.env.example`: `GEMINI_DIRECTOR_MODEL=gemini-3.8-flash` y `GEMINI_VISION_MODEL=gemini-3.5-flash-lite`.
- `tests/forge-v3-director.test.ts`: 23 pruebas. Las que asertaban `gemini-2.5-flash`/`gemini-2.5-flash-lite` por defecto ahora esperan `gemini-3.8-flash`/`gemini-3.5-flash-lite`; se añade la precedencia `GEMINI_DIRECTOR_MODEL` → `GEMINI_MODEL` → valor por defecto y se verifica que el modelo por defecto y el de respaldo no reciben `thinkingConfig`. Se mantiene una prueba con `gemini-2.5-flash-preview` fijado a mano para demostrar que la protección de `thinkingBudget: 512` sigue viva.
- `tests/forge-v3-quality.test.ts`: 8 pruebas. El mock registra modelo y configuración; se añaden modelo por defecto y ausencia de `thinkingConfig` en `3.x`, respaldo a `gemini-3.8-flash` cuando el ligero falla, log `status=failed` con motivo recortado a 160 caracteres y sin secretos, y `status=skipped` con `missing_api_key`.
- **G1:** `npx tsc --noEmit` → `0`; `npm run build` → `0`.
- **G2:** `npx vitest run` → `0` · **32 archivos · 266 pruebas** (261 previas + 5 nuevas).
- **G3:** comentarios inline en `geminiDirector.ts`, `qualityGate.ts` y `.env.example` → sin coincidencias; patrones de secreto (`sk-`, `AKIA`, `AIza`, clave privada PEM) en los cinco archivos tocados → sin coincidencias; `<svg`/`<path`/`dangerouslySetInnerHTML` no aparecen. Única referencia restante a `gemini-2.5` en `src`/`tests`: la prueba que fija `gemini-2.5-flash-preview` para validar la protección de `thinkingConfig`.
- **G4:** no ejecutada: el cambio es de modelo y de logging de servidor, sin efecto de interfaz. **G5:** no ejecutada. Sin commit.

```text
## HANDOFF_REPORT
AGENTE: forge-svg-engine (actualización de modelos Gemini y Gate B)
SPRINT: 2 · actualización de modelos (sin abrir S2.2)
ESTADO: completado y detenido
RUTAS TOCADAS: src/lib/ai/geminiDirector.ts, src/lib/ai/qualityGate.ts, .env.example, tests/forge-v3-director.test.ts, tests/forge-v3-quality.test.ts, .agents/state/SPRINT_BOARD.md
CAMBIOS: director por defecto en gemini-3.8-flash con respaldo gemini-3.5-flash-lite y precedencia GEMINI_DIRECTOR_MODEL→GEMINI_MODEL; visión por defecto en gemini-3.5-flash-lite con respaldo GEMINI_MODEL o gemini-3.8-flash; log [forge-gate] con modelo, ok/skipped/failed y motivo recortado a 160 sin secretos; thinkingConfig solo en modelos 2.5
CONTRATOS AFECTADOS: `DirectorResult`, `PhaseBBatchInput` y `QualityPhaseB` intactos; nuevos exports `DEFAULT_VISION_MODEL`, `VISION_FALLBACK_MODEL` y `GATE_REASON_MAX_LENGTH`; V1 y `?motor=clasico` intactos
COMPUERTAS: G1=0 G2=0/32 archivos/266 pruebas G3=sin coincidencias G4=no ejecutada G5=no ejecutada
AUTORREVISIÓN: pendiente de G5
DEUDA ABIERTA: commit atómico; sin llamada real a `gemini-3.8-flash`/`gemini-3.5-flash-lite` ni a Recraft, así que el 404 en cuentas nuevas solo está cubierto por mocks; las referencias a `gemini-2.5-*` en `.agents/prompts/08-hierro-creative-director.md` y `.agents/prompts/02-forge-svg-engine.md` quedan desactualizadas
SIGUIENTE PASO: probar ambos modelos con clave real y, si el 3.x acepta `thinkingConfig`, decidir si conviene reactivarlo; después S2.2 cuando se autorice
```

## Resiliencia 503 y validador creativo del director · 3 dic 2026

Estado: **cerrado** con G1, G2 y G3 verdes. No se tocó S2.2, Stripe, StepDelivery, pgvector ni Modal, y no se ejecutó G4 por no estar solicitada. El problema corregido era operativo: un pico HTTP 503 en `gemini-3.8-flash` hacía caer el director directamente a un modelo `-lite`, el `reason=` recortado a 160 caracteres mezclaba el 503 con los rechazos y el validador descartaba las cinco propuestas de Gemini (`rejected=5`) por no repetir la palabra literal de `school_signature`.

### Cadena de respaldo y reintento · `src/lib/ai/geminiDirector.ts`

- `DEFAULT_DIRECTOR_MODEL = "gemini-3.8-flash"` y `DIRECTOR_FALLBACK_CHAIN = ["gemini-3.7-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite"]`; `directorModels()` deduplica con `Set`, así que el modelo configurado nunca se repite.
- Ante HTTP 503 o 429 se hace **un** reintento del mismo modelo con `DIRECTOR_RETRY_BACKOFF_MS = 600`; en `NODE_ENV=test` el backoff es `0` y `GEMINI_RETRY_BACKOFF_MS` permite inyectarlo. El resto de errores (400, 404, timeout, JSON inválido) sigue saltando de modelo sin reintento.
- Log separado: `[forge-director] model=… gemini=N fallback=M source=… rejected=R modelErrors=<160> rejectedReasons=<160>`. `modelErrors` solo contiene fallos de modelo (`gemini-3.8-flash:http_503:… (retry)`) y `rejectedReasons` solo rechazos del validador (`0:side_by_side, 1:forbidden_composition`); ambos pasan por `redactDirectorReason()` y se recortan a 160 caracteres por separado.

### Validador creativo · `src/lib/ai/geminiDirector.ts`

- Se elimina la regex eliminatoria de `school_signature`: `SCHOOL_GEOMETRIES` vuelve a ser guía del system prompt y del respaldo determinista, no un filtro sobre sinónimos válidos.
- Rechazo estricto solo ante fallos reales: campos ausentes, respuesta vacía, iniciales ausentes o alteradas, palabras de `SOLID_COMPOSITION_BANS` (más `sports logo`, `sans-serif` y `king crown`, comprobadas antes del saneador), falta de geometría real, patrón lado a lado sobre arco/base, arco o pedestal en arquetipos que no lo admiten, corona sin las tres puntas y propuestas por encima de `MAX_TOLERATED_PROMPT_WORDS = 70`.
- Reparación automática antes de descartar: si faltan `#000000`/`#FFFFFF` se antepone `styleAnchor(initials)`; si la propuesta queda por debajo de 22 palabras se añade el relleno compacto `open counters, clean forged silhouette`; las propuestas de 56 a 70 palabras se aceptan sin recortar.
- El rechazo por `duplicate_arch` y el resto de motivos se registran con el índice del arquetipo en orden canónico, para que quepan más motivos en los 160 caracteres.

### Quality Gate Fase B · `src/lib/ai/qualityGate.ts`

- `auditRasterBatchPhaseB()` aplica el mismo reintento: un 503/429 en `gemini-3.5-flash-lite` se reintenta una vez con `GATE_RETRY_BACKOFF_MS = 600` (0 en pruebas) antes de pasar a `gemini-3.8-flash`. El log `[forge-gate]` conserva `status=ok|skipped|failed` y el `reason=` recortado.

### Pruebas y compuertas

- `tests/forge-v3-director.test.ts`: 26 pruebas. Nuevas: reintento + salto de 503 a `gemini-3.7-flash` sin tocar el modelo `-lite`, log separado `modelErrors=`/`rejectedReasons=` con ambos campos bajo 160 caracteres, y aceptación de cinco geometrías creativas con sinónimos (`oval border`, `symmetrical forged scrolls`, `forged sweep`, `shared horizontal beam`) manteniendo bloqueado `solid filled shield`/`spiky crown`. Actualizadas las expectativas de la cadena de respaldo y del presupuesto tolerado.
- `tests/forge-v3-quality.test.ts`: 15 pruebas, con un 503 transitorio que se reintenta en el mismo modelo y termina en `status=ok`.
- **G1:** `npx tsc --noEmit` → `0`; `npm run build` → `0`.
- **G2:** `npx vitest run` → `0` · **32 archivos · 270 pruebas** (266 previas + 4 nuevas).
- **G3:** comentarios inline en `geminiDirector.ts`, `qualityGate.ts` y las dos suites → sin coincidencias; patrones de secreto (`sk-`, `AKIA`, `AIza`, Bearer largo, clave privada PEM) → sin coincidencias; sin `<svg`/`<path`/`dangerouslySetInnerHTML` nuevos.
- **G4:** no ejecutada: el cambio es de resiliencia y validación de servidor, sin efecto de interfaz. **G5:** no ejecutada. Sin commit.

```text
## HANDOFF_REPORT
AGENTE: forge-svg-engine (resiliencia 503 y validador creativo)
SPRINT: 2 · hotfix transversal (sin abrir S2.2)
ESTADO: completado y detenido
RUTAS TOCADAS: src/lib/ai/geminiDirector.ts, src/lib/ai/qualityGate.ts, tests/forge-v3-director.test.ts, tests/forge-v3-quality.test.ts, .agents/state/SPRINT_BOARD.md
CAMBIOS: reintento único con backoff de 600 ms ante 503/429 en director y Gate B; cadena 3.8→3.7→3.5→3.5-lite sin duplicados; log separado modelErrors/rejectedReasons a 160 caracteres; school_signature deja de eliminar propuestas; anclaje de estilo, relleno compacto y tolerancia hasta 70 palabras; se mantienen bloqueadas las palabras de SOLID_COMPOSITION_BANS y el patrón lado a lado
CONTRATOS AFECTADOS: `DirectorResult`, `DirectorInput` y `PhaseBBatchInput` intactos; nuevos exports `DIRECTOR_FALLBACK_CHAIN`, `DIRECTOR_RETRY_BACKOFF_MS`, `DIRECTOR_RETRYABLE_STATUSES`, `MAX_TOLERATED_PROMPT_WORDS` y `GATE_RETRY_BACKOFF_MS`; el log `[forge-director]` sustituye `reason=` por `modelErrors=`/`rejectedReasons=`; V1 y `?motor=clasico` intactos
COMPUERTAS: G1=0 G2=0/32 archivos/270 pruebas G3=sin coincidencias G4=no ejecutada G5=no ejecutada
AUTORREVISIÓN: pendiente de G5
DEUDA ABIERTA: commit atómico; el reintento y la tolerancia de 70 palabras solo están cubiertos por mocks, sin llamada real a Gemini; si Gemini omite las iniciales en una propuesta, sigue cayendo al respaldo determinista por `initials_missing`
SIGUIENTE PASO: S2.2 cuando se autorice; conviene validar con clave real un pico 503 y revisar en 390×844 que las cinco propuestas creativas se mantienen
```

## Hotfix de parseo JSON y cadena de respaldo de Gate B · 3 dic 2026

Estado: **cerrado** con G1, G2 y G3 verdes. No se tocó S2.2, Stripe, StepDelivery, el director ni Recraft, y G4/G5 no se ejecutaron por no estar solicitadas. Fallo real corregido: `gemini-3.5-flash-lite` devolvió `sdk_error:json_parse_error` en la auditoría de 5 imágenes y el respaldo `gemini-3.8-flash` respondió 503, con lo que Gate B cerraba todas las propuestas por una sola salida mal formateada.

### Parseo robusto · `src/lib/ai/qualityGate.ts`

- `stripMarkdownFence()` retira vallas ```` ```json … ``` ```` antes de parsear, igual que `geminiDirector.ts`; después se recorta del primer `{` al último `}`.
- El parseo ya no devuelve `null` en silencio: lanza `json_parse_error`, `json_parse_error:no_object`, `json_parse_error:empty_response` o `schema_mismatch`, y el mensaje incorpora los primeros `GATE_PARSE_SNIPPET_LENGTH = 60` caracteres de la respuesta pasados por `sanitizeGateSnippet()` (redacta `AIza…`, `api_key`, `key`, `token`, `authorization` y `bearer`). El `reason=` del log `[forge-gate]` sigue recortado a 160 caracteres, así que el diagnóstico entra sin romper el formato.
- `responseMimeType: "application/json"` se mantiene y `maxOutputTokens` sube de `800` a `GATE_MAX_OUTPUT_TOKENS = 2048` para no truncar la auditoría de cinco imágenes.

### Cadena de respaldo · `src/lib/ai/qualityGate.ts`

- `visionModels()` devuelve `[...new Set([primario, "gemini-3.5-flash", "gemini-3.7-flash", general])]`, con `primario = GEMINI_VISION_MODEL || gemini-3.5-flash-lite` y `general = GEMINI_MODEL || gemini-3.8-flash`. La deduplicación evita repetir un modelo configurado a mano.
- Se conserva el reintento único ante 503/429 por modelo con `GATE_RETRY_BACKOFF_MS = 600` (0 en pruebas e inyectable por `GEMINI_RETRY_BACKOFF_MS`); el resto de errores salta de modelo de inmediato.

### Pruebas y compuertas

- `tests/forge-v3-quality.test.ts`: 18 pruebas (15 previas + 3 nuevas). Nuevas: auditoría envuelta en vallas markdown que se acepta en el primer intento, recorrido completo de la cadena cuando los tres primeros modelos devuelven 503 dos veces y responde `gemini-3.8-flash`, y `json_parse_error` con fragmento sanitizado y sin secreto en el `reason`. Ajustadas las expectativas de caída (`gemini-3.5-flash-lite` → `gemini-3.5-flash`) y del fallo total de la cadena; se añade comprobación de `responseMimeType` y de `maxOutputTokens >= 2048`.
- **G1:** `npx tsc --noEmit` → `0`; `npm run build` → `0`.
- **G2:** `npx vitest run` → `0` · **32 archivos · 273 pruebas** (270 previas + 3 nuevas).
- **G3:** comentarios inline en `qualityGate.ts` y `tests/forge-v3-quality.test.ts` → sin coincidencias; patrones `AIza…`, `sk_live_`, `sk_test_` → sin coincidencias; sin secretos nuevos ni cambios en S2.2/Stripe.
- **G4:** no ejecutada, sin cambios de interfaz. **G5:** no ejecutada. Sin commit.

```text
## HANDOFF_REPORT
AGENTE: forge-svg-engine (hotfix Gate B, parseo y cadena)
SPRINT: 2 · hotfix transversal (sin abrir S2.2)
ESTADO: completado y detenido
RUTAS TOCADAS: src/lib/ai/qualityGate.ts, tests/forge-v3-quality.test.ts, .agents/state/SPRINT_BOARD.md
CAMBIOS: limpieza de vallas markdown y extracción del objeto antes de JSON.parse; errores de parseo con 60 caracteres sanitizados de la respuesta; maxOutputTokens 2048 con responseMimeType application/json; cadena deduplicada flash-lite → gemini-3.5-flash → gemini-3.7-flash → GEMINI_MODEL/3.8-flash conservando el reintento 503/429
CONTRATOS AFECTADOS: `auditRasterBatchPhaseB` y `PhaseBBatchInput` intactos; `parsePhaseBResponse` pasa a lanzar en vez de devolver null; nuevos exports `VISION_SECONDARY_MODELS`, `GATE_PARSE_SNIPPET_LENGTH` y `GATE_MAX_OUTPUT_TOKENS`; se conserva `VISION_FALLBACK_MODEL`; director, Stripe y V1 sin tocar
COMPUERTAS: G1=0 G2=0/32 archivos/273 pruebas G3=sin coincidencias G4=no ejecutada G5=no ejecutada
AUTORREVISIÓN: pendiente de G5
DEUDA ABIERTA: commit atómico; el hotfix está cubierto por mocks, sin llamada real a `gemini-3.5-flash-lite` ni a `gemini-3.8-flash`; si los cuatro modelos devuelven JSON inválido, Gate B sigue cerrando y ahora lo deja diagnosticado en 160 caracteres
SIGUIENTE PASO: S2.2 cuando se autorice; conviene reproducir con clave real una respuesta fenced y un 503 encadenado para confirmar la nueva cadena en producción
```

## Extractor JSON de Gate B y respaldo `latest` · 3 dic 2026

Estado: **cerrado** con G1, G2 y G3 verdes. No se tocó S2.2, Stripe, StepDelivery, Recraft ni la UI, y G4/G5 no se ejecutaron por no estar solicitadas. Fallo real corregido: el extractor recortaba siempre del primer `{` al último `}`, así que un array suelto de auditorías `[{…},{…}]` o un objeto con corchetes internos se enviaba a `JSON.parse` como texto inválido y Gate B cerraba con `json_parse_error`.

### Extractor JSON · `src/lib/ai/qualityGate.ts`

- `attemptJsonParse()` intenta primero `JSON.parse` sobre el texto ya limpio de vallas markdown, sin recortar llaves ni corchetes, de modo que un JSON válido se acepta tal cual.
- Si el parseo directo falla, `extractJsonPayload()` compara la posición del primer `{` y del primer `[` y recorta el contenedor correcto (`[...]` hasta el último `]` o `{...}` hasta el último `}`); nunca aplica `{`..`}` sobre un array de objetos. Si el contenedor no existe o está truncado se mantienen `json_parse_error:no_object`, `json_parse_error:empty_response` y `json_parse_error:<fragmento sanitizado>`.
- `normalizePhaseBPayload()` y `combinePhaseBAudits()` aceptan un array suelto de auditorías (o un objeto con una única clave que contiene ese array) y lo agregan al objeto envolvente que espera Zod: las seis banderas obligatorias pasan solo si son `true` en todas las entradas, `forgeWelded`/`logoFree`/`crownCanonical` se combinan solo cuando alguna entrada las declara, y `reasons` se concatena sin duplicados. Un objeto con banderas propias pasa intacto.
- La instrucción de Fase B fija el objeto JSON exacto, indica que debe agregar las N imágenes y prohíbe devolver un array suelto o envolver el objeto en otra clave; se mantienen `responseMimeType: "application/json"` y `maxOutputTokens: 2048`.

### Cadena de respaldo · `qualityGate.ts` y `geminiDirector.ts`

- Gate B: `visionModels()` añade `VISION_LATEST_FALLBACK_MODEL = "gemini-flash-lite-latest"` al final de la cadena deduplicada, después de `GEMINI_MODEL || gemini-3.8-flash`, para cubrir picos 503 de todos los modelos `3.x` estándar.
- Director: `DIRECTOR_FALLBACK_CHAIN` pasa a `["gemini-3.7-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-flash-lite-latest"]`, también con deduplicación por `Set` en `directorModels()`. Se conservan el reintento único 503/429 con backoff y el resto de la lógica del director sin cambios.

### Pruebas y compuertas

- `tests/forge-v3-quality.test.ts`: 19 pruebas (18 previas + 1 nueva). La nueva envía un array `[{...auditoría...}, {...auditoría...}]` en formato crudo: el caso con dos auditorías aprobadas se agrega y pasa, y el caso con `logoFree: false` en la segunda se rechaza conservando el motivo, ambos en una sola llamada al modelo.
- `tests/forge-v3-director.test.ts`: se actualiza la expectativa de `DIRECTOR_FALLBACK_CHAIN` con `gemini-flash-lite-latest` al final; el resto de la suite del director queda igual.
- **G1:** `npx tsc --noEmit` → `0`; `npm run build` → `0`.
- **G2:** `npx vitest run` → `0` · **32 archivos · 274 pruebas** (273 previas + 1 nueva).
- **G3:** comentarios inline en `qualityGate.ts`, `geminiDirector.ts` y las dos suites → sin coincidencias; patrones `AIza…`, `sk_live_`, `sk_test_` → sin coincidencias; sin secretos nuevos ni cambios en S2.2/Stripe.
- **G4:** no ejecutada, sin cambios de interfaz. **G5:** no ejecutada. Sin commit.

```text
## HANDOFF_REPORT
AGENTE: forge-svg-engine (extractor JSON de Gate B y respaldo latest)
SPRINT: 2 · micro-fix transversal (sin abrir S2.2)
ESTADO: completado y detenido
RUTAS TOCADAS: src/lib/ai/qualityGate.ts, src/lib/ai/geminiDirector.ts, tests/forge-v3-quality.test.ts, tests/forge-v3-director.test.ts, .agents/state/SPRINT_BOARD.md
CAMBIOS: parseo directo del JSON limpio antes de recortar; recorte del contenedor correcto (array u objeto) según la primera apertura; normalización de array suelto o de objeto con array interno a una auditoría agregada antes de Zod; instrucción con el objeto JSON exacto y prohibición de arrays sueltos; `gemini-flash-lite-latest` al final de la cadena de Gate B y del director
CONTRATOS AFECTADOS: `auditRasterBatchPhaseB`, `PhaseBBatchInput`, `QualityPhaseB`, `DirectorResult` y `DirectorInput` intactos; nuevo export `VISION_LATEST_FALLBACK_MODEL`; `DIRECTOR_FALLBACK_CHAIN` gana un elemento; `parsePhaseBResponse` sigue lanzando errores tipados por texto; V1 y `?motor=clasico` intactos
COMPUERTAS: G1=0 G2=0/32 archivos/274 pruebas G3=sin coincidencias G4=no ejecutada G5=no ejecutada
AUTORREVISIÓN: pendiente de G5
DEUDA ABIERTA: commit atómico; el extractor y la cadena solo están cubiertos por mocks, sin llamada real a `gemini-flash-lite-latest`; `parseDirection` del director sigue recortando `{`..`}` y no normaliza arrays, aunque su contrato exige un objeto
SIGUIENTE PASO: S2.2 cuando se autorice; conviene reproducir con clave real una respuesta en array y un 503 encadenado hasta el modelo `latest`
```

## Gate B por lámina y reintento selectivo · 3 dic 2026

Estado: **cerrado** con G1, G2 y G3 verdes. No se tocó S2.2, Stripe, StepDelivery, la descarga, Recraft, la UI ni los prompts del director, y G4/G5 no se ejecutaron por no estar solicitadas. Fallo real corregido: con `[forge-director] gemini=5` el log mostraba `[forge-gate] status=ok passed=0` dos veces, se quemaban 10 renders de Recraft en ~56 s y la sesión terminaba en «Las cinco láminas han sido rechazadas por el Quality Gate» con 0 propuestas, porque Gate B agregaba las cinco imágenes con lógica todo-o-nada y exigía `leftToRight` y un OCR estricto sobre monogramas apilados o entrelazados.

### Auditoría por lámina · `src/lib/ai/qualityGate.ts`

- `PhaseBBatchResult` extiende `QualityPhaseB` con `items: PhaseBItemVerdict[]`, `passedCount` y `total`. Cada `PhaseBItemVerdict` declara `index`, `passed`, `criticalPass`, `initialsReadable`, `score`, `failedFlags`, `softFlags` y `reasons`.
- La instrucción de Fase B pide **un array JSON con un objeto por imagen, en orden**, con `index`, `flatBlackOnWhite` y `legible`; prohíbe agregar el lote en un solo veredicto y prohíbe envolver el array en otra clave. Acepta además un objeto agregado como respuesta de un solo elemento y lo replica sobre el lote, así que un modelo que ignore el formato no rompe la sesión.
- `collectPhaseBAuditRecords()`, `alignPhaseBAuditRecords()` y `parsePhaseBAudits()` alinean cada auditoría por su `index` declarado y caen a la posición del array si falta o está fuera de rango. Si una entrada concreta no valida con Zod, ese slot queda como `not_audited` (blando, `passed: true`) en vez de anular el lote; si ninguna entrada valida, se mantiene `schema_mismatch` y el respaldo de modelo.
- `verdictForAudit()` separa defectos duros de señales blandas. **Duros:** `animalFree === false` (`animal`), `threeDFree === false` o `flatBlackOnWhite === false` (`not_flat`), `logoFree === false` (`logo`) y `legible === false` (`illegible`). **Blandos:** `initialsMatch`, `leftToRight`, `extraTextFree`, `finialMatches`, `forgeWelded` y `crownCanonical`; restan puntuación (`initials_mismatch` 25, `extra_text` 20, `unwelded` 15, `finial_mismatch` 12, `crown_off_canon` 12, `non_ltr` 0) y nunca descartan la lámina. Un hierro apilado, espejado, vertical o con ligadura escultórica se entrega aunque el OCR de `-lite` dude.
- `aggregatePhaseB()` conserva la vista agregada para compatibilidad: `passed` solo si pasan todas, banderas AND, `reasons` sin duplicados. El orquestador ya no usa ese agregado para decidir.

### Reintento selectivo y rescate · `src/app/api/forge/sessions/route.ts`

- `SlotGate` guarda `passed`, `index`, `phaseAPassed`, `criticalPass` y `reasons`. `evaluate()` cruza Fase A por slot con `phaseB.items` y solo suspende una lámina si falla Gate A o tiene un defecto duro de Gate B. Sin clave de Gemini (`phaseB === null`) se mantiene el comportamiento anterior: Gate A decide.
- Tras la primera auditoría solo se regeneran los slots suspendidos; el mapa de veredictos de los slots limpios se conserva y no se reaudita el lote completo. El reintento vuelve a evaluar únicamente los slots regenerados y los fusiona.
- Política de rescate: si el reintento no pasa y la lámina anterior sí pasó Gate A con `criticalPass`, se conserva la anterior. Si tras el reintento quedan cuatro limpias, la sesión se cierra con esas cuatro propuestas; el evento `failed` con `QUALITY_REJECTED` solo aparece si ninguna lámina supera Gate A y los criterios duros.

### Log `[forge-gate]`

- `status=ok passed=X/Y` siempre, y cuando `X < Y` se añade `failed=#<índice>:<flags+>[<primer motivo>]` por lámina, unido por comas y recortado a 160 caracteres con `redactGateReason()`. Ejemplo real de prueba: `gate=B model=gemini-3.5-flash-lite status=ok passed=4/5 failed=#3:animal(cabeza de toro ilustrada)`.

### Pruebas y compuertas

- `tests/forge-v3-quality.test.ts`: 23 pruebas. Nuevas o reescritas: auditoría por lámina con 4/5 limpias y solo `#2:logo` marcado (incluye `passed=4/5` y `failed=` en el log), aislamiento de un `animalFree: false` en su slot con las otras cuatro intactas, monograma apilado con `leftToRight: false` e `initialsMatch: false` que se entrega con `softFlags` y `score < 100`, rechazo duro de `flatBlackOnWhite: false`, `threeDFree: false` y `legible: false`, contenedor `{ items: [...] }` con slots no auditados en blando, y las antiguas pruebas de sans-serif y corona de almenas reescritas como penalización blanda (`unwelded`, `crown_off_canon`) sin descartar la lámina.
- `tests/forge-v3-gate-retry.test.ts`: 2 pruebas nuevas del orquestador con `qualityGate` mockeado. Con 5 láminas y el slot 2 suspendido, Recraft recibe exactamente 6 llamadas (5 + 1 reintento), Gate B ve lotes `[5, 1]`, se emite un único `retrying` para el slot 2 y se completan las cinco propuestas. Si el reintento vuelve a suspender, se completa con los slots `[0, 1, 3, 4]` sin evento `failed` y con `auditing.passed = 4`.
- **G1:** `npx tsc --noEmit` → `0`; `npm run build` → `0`.
- **G2:** `npx vitest run` → `0` · **33 archivos · 280 pruebas** (32/274 previas + 4 nuevas de Gate B + 2 del orquestador).
- **G3:** comentarios inline en `qualityGate.ts`, la ruta de sesiones y las dos suites → sin coincidencias; patrones `AIza…`, `sk_live_`, `sk_test_` y clave privada PEM → sin coincidencias; `<svg`, `<path`, `image/svg+xml` y `dangerouslySetInnerHTML` en Gate B y en la ruta → sin coincidencias. S2.2, Stripe y el paso de descarga intactos.
- **G4:** no ejecutada, sin cambios de interfaz. **G5:** no ejecutada. Sin commit.

```text
## HANDOFF_REPORT
AGENTE: forge-svg-engine (Gate B por lámina y reintento selectivo)
SPRINT: 2 · hotfix transversal (sin abrir S2.2)
ESTADO: completado y detenido
RUTAS TOCADAS: src/lib/ai/qualityGate.ts, src/app/api/forge/sessions/route.ts, tests/forge-v3-quality.test.ts, tests/forge-v3-gate-retry.test.ts, .agents/state/SPRINT_BOARD.md
CAMBIOS: veredicto individual por lámina con index, criticalPass, initialsReadable, score, failedFlags, softFlags y reasons; instrucción de Fase B con array de N objetos y prohibición de agregar el lote; leftToRight e initialsMatch degradados a señal blanda con penalización; rechazo duro limitado a animal, color/3D/degradado, escudo macizo o e-sports y garabato ilegible; orquestador que reintenta solo los slots suspendidos, conserva los limpios y rescata la lámina anterior si el reintento falla; log passed=X/Y con failed= por índice y flags recortado a 160
CONTRATOS AFECTADOS: `auditRasterBatchPhaseB` devuelve `PhaseBBatchResult` (extiende `QualityPhaseB` con `items`, `passedCount` y `total`); nuevos exports `PhaseBItemVerdict` y `PhaseBBatchResult`; `PhaseBBatchInput` y `QualityPhaseB` intactos; `forgeEventSchema` intacto; V1 y `?motor=clasico` intactos; Stripe, S2.2 y descarga sin tocar
COMPUERTAS: G1=0 G2=0/33 archivos/280 pruebas G3=sin coincidencias G4=no ejecutada G5=no ejecutada
AUTORREVISIÓN: pendiente de G5
DEUDA ABIERTA: commit atómico; todo está cubierto con mocks, sin llamada real a `gemini-3.5-flash-lite` sobre un lote apilado ni a Recraft; `forgeWelded` y `crownCanonical` dejan de ser bloqueantes, así que una lámina con letras sans-serif o corona de almenas se entrega penalizada; el coste de Gemini sigue siendo una llamada por lote de reintento
SIGUIENTE PASO: S2.2 cuando se autorice; antes conviene reproducir con clave real un lote de 5 con una lámina apilada para confirmar `passed=4/5` y el rescate en producción
```

## Gate B por imagen y jerarquía del remate · 3 dic 2026

Estado: **cerrado** con G1, G2 y G3 verdes. No se tocó S2.2, Stripe, StepDelivery, la descarga, Recraft, la UI ni el motor V1. Dos fallos reales corregidos: (1) `[forge-gate] gate=B status=failed reason=json_parse_error` al auditar cinco láminas en un solo array, con la sesión auditando solo `0/1` y dejando las cuatro primeras sin auditar; (2) el director y Gate B aceptaban coronas murales/almenadas y remates contrarios a lo pedido (`CRUZ`/`CORONA`/`NINGUNO`).

### Visión por imagen · `src/lib/ai/qualityGate.ts`

- `auditRasterBatchPhaseB()` conserva firma y contrato `PhaseBBatchResult`, pero ejecuta **una llamada de Vision por lámina** con `GATE_CONCURRENCY = 5` mediante `mapWithConcurrency()`. Ya no pide un array de cinco objetos: cada llamada pide un único objeto JSON plano y compacto con `maxOutputTokens: GATE_MAX_OUTPUT_TOKENS = 512`, `responseMimeType: "application/json"` y `reason` de una sola frase corta. `PhaseBBatchInput` y `QualityPhaseB` intactos.
- `extractAuditRecord()` acepta el objeto plano, un array de un elemento o el contenedor `{ items: [...] }`; `parsePhaseBAudit(text, index)` valida con Zod y `verdictForAudit()` construye el `PhaseBItemVerdict` del slot. Un JSON roto o un esquema inválido se aísla a ese slot (`not_audited` blando) sin escalar a otro modelo, sin anular las otras cuatro láminas y sin coste multiplicado; solo si las cinco quedan sin auditar se devuelve `null` y decide Gate A.
- Cadena de respaldo reordenada y deduplicada con `Set`: `[GEMINI_VISION_MODEL || "gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-3.5-flash", "gemini-3.7-flash", GEMINI_MODEL || "gemini-3.8-flash"]`. Así el modelo ligero estable se intenta antes de chocar con los `3.x` en 503. Se mantiene el reintento único ante 429/503 y el log `[forge-gate] model=<usados> status=ok passed=X/Y audited=A/Y` con `failed=#<índice>:<flags>(<motivo>)` recortado a 160 caracteres y sin secretos.
- Nuevos rechazos duros por lámina: `muralCrownFree === false` (`mural_crown`: corona mural o almenada, almenas de castillo, torreón, barra dentada o peine), `finialCorrect === false` (`finial_contradiction`: remate contrario al elegido) y `brokenFrameFree === false` (`broken_frame`: marco roto o asimétrico no solicitado). `crownCanonical`, `finialMatches`, `initialsMatch`, `leftToRight`, `extraTextFree` y `forgeWelded` siguen siendo señales blandas con penalización.

### Jerarquía del remate · `taurineCanon.ts` y `geminiDirector.ts`

- `SOLID_COMPOSITION_BANS` y `CANON_PROMPT_BANS` incorporan `mural crown`, `crenellated`, `crenellation`, `castle`, `turret`, `notched bar`, `toothed`, `comb` y `rampart`; `FORBIDDEN_COMPOSITION_PATTERN` los rechaza por slot en la respuesta de Gemini.
- `TAURINE_FINIALS.CRUZ` describe ahora `small clean traditional forged iron cross centered cleanly above the welded monogram`. Con `finial === "CRUZ"` el respaldo determinista añade la cruz al slot 0 y el slot coronado usa la cruz en lugar de la corona; `finialGeometry()` mide el prompt completo (ancla incluida) y cae al remate corto si no cabe en 48 palabras.
- El validador exige cruz en el slot 0 y en el coronado cuando el cliente pidió `CRUZ`, rechaza cualquier `crown`/`coronet` (`crown_conflict`), exige corona de tres puntas o coroneta en el slot coronado (`crown_missing`), rechaza cruz en los slots con remate cuando pidió `CORONA` (`cross_conflict`) y bloquea coronas, coronetas y cruces no pedidas cuando pidió `NONE` (`finial_conflict`). `ESPUELA` y `ANCLA` exigen su remate en el slot coronado.
- `composeDirectorContents()` envía una línea `Finial requirement:` con la jerarquía del remate elegido y `directorSystem()` declara que el remate del cliente prevalece sobre el adorno de la escuela y prohíbe coronas murales, almenas, torreones, barras dentadas y marcos rotos.
- El slot `Arco de forja` de `TRADICIONAL` pasa a `single smooth open thin forged arch curve above the welded letters, one unbroken stroke growing from a letter terminal, never a closed contour`, sin contornos cerrados ni medios escudos.
- `archetypeLabelFor(archetype, finial)` renombra el slot coronado a **Hierro con cruz tradicional** cuando el remate es `CRUZ`; la ruta de sesiones lo usa tanto en la forja nueva como en la sesión cacheada.

### Pruebas y compuertas

- `tests/forge-v3-quality.test.ts`: 29 pruebas. Nuevas: una llamada por lámina (`imageParts` = `[1,1,1,1,1]`, 512 tokens), prioridad de `gemini-flash-lite-latest` antes de los `3.x`, aislamiento del fallo de parseo de una lámina con `audited=4/5` y las otras cuatro auditadas, rechazo duro de corona mural, de remate contrario a `CRUZ` (con la instrucción `The requested finial is CRUZ` en el prompt) y de marco roto.
- `tests/forge-v3-director.test.ts`: 27 pruebas. Nueva: `TRADICIONAL` + `finial: "CRUZ"` con cruz en el slot 0 y en el coronado, cero `crown`/`coronet`, presupuesto ≤ 48 palabras, título `Hierro con cruz tradicional`, rechazo `0:cross_missing`/`2:cross_missing` y `3:crown_conflict` ante `coronet`.
- **G1:** `npx tsc --noEmit` → `0`; `npm run build` → `0` (los dos primeros intentos fallaron de forma transitoria al descargar `Cormorant_Garamond` desde `next/font`; el tercero compiló limpio; `layout.tsx` no se tocó).
- **G2:** `npx vitest run` → `0` · **33 archivos · 287 pruebas**.
- **G3:** comentarios inline en `qualityGate.ts`, `taurineCanon.ts`, `geminiDirector.ts` y la ruta de sesiones → sin coincidencias; `AIza…`, `sk_live_`, `sk_test_` y clave privada PEM → sin coincidencias; `<svg`, `<path`, `image/svg+xml` y `dangerouslySetInnerHTML` → sin coincidencias. S2.2, Stripe y descarga intactos.
- **G4:** no ejecutada, sin cambios de interfaz. **G5:** no ejecutada. Sin commit.

```text
## HANDOFF_REPORT
AGENTE: forge-svg-engine + hierro-creative-director (Gate B por imagen y remate estricto)
SPRINT: 2 · hotfix transversal (sin abrir S2.2)
ESTADO: completado y detenido
RUTAS TOCADAS: src/lib/ai/qualityGate.ts, src/lib/ai/taurineCanon.ts, src/lib/ai/geminiDirector.ts, src/app/api/forge/sessions/route.ts, tests/forge-v3-quality.test.ts, tests/forge-v3-director.test.ts, .agents/state/SPRINT_BOARD.md
CAMBIOS: Gate B hace una llamada de Vision por lámina en paralelo (máx. 5) con objeto JSON plano de 512 tokens; un parseo roto se aísla a su slot sin tumbar el lote ni escalar de modelo; cadena primaria + gemini-flash-lite-latest antes de los 3.x; nuevos rechazos duros mural_crown, finial_contradiction y broken_frame; bans de corona mural, almenas y barras dentadas; cruz obligatoria en slot 0 y coronado con CRUZ, corona de tres puntas solo con CORONA, cero remates no pedidos con NONE; arco tradicional de un solo trazo abierto; título Hierro con cruz tradicional
CONTRATOS AFECTADOS: `auditRasterBatchPhaseB` y `PhaseBBatchResult` intactos; `PhaseBBatchInput` y `QualityPhaseB` intactos; `auditRasterPhaseA` intacto; nuevos exports `GATE_CONCURRENCY`, `VISION_MODEL_CHAIN`, `CROSS_FINIAL_CLAUSE_EN`, `CROSS_FINIAL_SHORT_CLAUSE_EN` y `archetypeLabelFor`; `GATE_MAX_OUTPUT_TOKENS` baja de 2048 a 512; se elimina `VISION_SECONDARY_MODELS`; `forgeEventSchema` intacto; Stripe, S2.2 y descarga sin tocar
COMPUERTAS: G1=0 G2=0/33 archivos/287 pruebas G3=sin coincidencias G4=no ejecutada G5=no ejecutada
AUTORREVISIÓN: pendiente de G5
DEUDA ABIERTA: commit atómico; todo está cubierto con mocks, sin llamada real a Vision sobre cinco láminas ni a Recraft; un slot sin auditar se entrega con `not_audited` (30 de penalización) porque decide Gate A; la cadena de respaldo se recorre por imagen, así que un 503 general multiplica llamadas por lámina; `NINGUNO` bloquea coronas y cruces solo en el slot 0 y en el coronado, y el resto de escuelas conserva su adorno canónico
SIGUIENTE PASO: S2.2 cuando se autorice; antes conviene reproducir con clave real una forja de cinco láminas con `finial: "CRUZ"` y confirmar `audited=5/5`, cero `json_parse_error` y el título nuevo
```

## Cierre de motor V3 · Gate B calibrado, geometría y referencia multimodal · 3 dic 2026

Estado: **cerrado** con G1, G2 y G3 verdes. No se tocó S2.2, Stripe, StepDelivery, pgvector ni Modal, y no se creó commit. Tres bloques cohesivos: (1) Gate B deja de rechazar por ausencia de remate y el orquestador rescata la mejor lámina fronteriza; (2) proporciones y geometría limpia en las cinco siluetas; (3) foto o boceto de referencia opcional, solo multimodal en Gemini y nunca persistido.

### Gate B calibrado · `src/lib/ai/qualityGate.ts`

- El esquema de visión separa dos conceptos que antes compartían un booleano: `finialCorrect` (el remate pedido está presente) y `finialContradiction` (se dibujó el remate contrario o uno prohibido). Solo `finialContradiction === true` produce el rechazo duro `finial_contradiction`; `finialCorrect === false` pasa a la señal blanda `finial_absent` con 15 de penalización. Un monograma puro, un asta compartida o un arco sin la cruz pedida ya no se rechazan.
- `brokenFrameFree === false` sigue siendo rechazo duro, pero la instrucción acota el concepto: solo escudos cerrados deformes y marcos rotos o asimétricos no solicitados. Un arco abierto simétrico, una media luna o una peana inferior de ancla intencionada nunca son `broken_frame`.
- `PHASE_B_HARD_FLAGS` incorpora `finialContradiction` y el JSON de 512 tokens lo incluye explícitamente; `extractAuditRecord()` lo reconoce como campo de auditoría.

### Rescate fronterizo y pie de foto · `src/app/api/forge/sessions/route.ts`

- Se conserva el reintento selectivo de **1 intento por slot fallido**. `SlotGate` gana `score`, `severe`, `borderlineOnly` y `rescued`; `gateSeverity()` clasifica los flags: severos `animal`, `not_flat`, `logo`, `illegible`, `mural_crown`; fronterizos `finial_contradiction` y `broken_frame`.
- Si tras el reintento un slot sigue fallando solo por un criterio fronterizo, superó Gate A y no tiene defectos severos, se entrega el intento con mejor puntuación entre el primero y el reintento. Así la sesión devuelve las cinco láminas completas en vez de dejar un hueco; un fallo severo sigue descartando el slot.
- `clientReasonFor(archetype, finial)` en `taurineCanon.ts` cambia el pie de foto del arquetipo coronado a **«Ligadura compacta con la cruz arriba…»** cuando el remate es `CRUZ`, conservando «con la corona arriba» en el resto. Se aplica en el respaldo determinista, en la forja nueva y en la sesión cacheada de la ruta.

### Proporciones y geometría limpia · `taurineCanon.ts` y `geminiDirector.ts`

- `ARQ_ASTA_COMPARTIDA` abandona el espejo de la primera letra: monograma escalonado en el que la segunda se encaja en la diagonal de la primera, ambas mirando a la derecha y con `never mirrored or reversed letters, strictly readable left-to-right`. La misma regla anti-espejo entra en las variantes de asta de `MONOGRAMA`, `HERALDICO` y `GEOMETRICO`, con `reflected` en lugar de `mirrored` y la firma de arquitectura ampliada con `reflect` y `stepped interlock`.
- `ARQ_CORONA_GANADERA` fija la escala: iniciales a tamaño completo y coroneta abierta de tres puntas con puntos al **veinte por ciento** de la altura del monograma, nunca más ancha que las letras y con `no cross` cuando el cliente no pidió cruz. El system prompt del director añade el párrafo completo de proporciones (75 % de altura para las iniciales, corona al 20 %, trazo coincidente, aire superior).
- `ARQ_ARCO_FORJA` de `TRADICIONAL` pasa a un arco semicircular simétrico de grosor uniforme y prohíbe `wavy tilde`, `S-curve`, contorno cerrado y floritura ladeada.
- `ARQ_SELLO_ANCLA` de `TRADICIONAL` pasa a monograma soldado compacto apoyado sobre un gancho de ancla o media luna ascendente simétrico, y prohíbe dos letras apiladas partidas por una barra horizontal central.
- El director incorpora al system prompt las tres reglas transversales (proporción de corona, simetría del arco, base de ancla) y la prohibición explícita de letras espejadas, invertidas o al revés. Todos los prompts deterministas siguen dentro de 28–48 palabras, ancla de 19 incluida.

### Referencia opcional multimodal · ruta de sesiones, director y Paso 3

- `POST /api/forge/sessions` acepta `referenceImage?: { mimeType, dataBase64 }` validado con Zod estricto, whitelist `image/jpeg | image/png | image/webp`, base64 canónico, comprobación de **magic bytes reales** del buffer decodificado y límite duro de **2 MB**. Responde `400` en español para MIME no admitido, base64 ilegible, contenido que no coincide con el formato declarado o tamaño excesivo. El campo se retira del cuerpo antes de validar el resto con `forgeSessionRequestSchema`.
- Privacidad: la referencia vive solo en memoria durante la petición. No entra en `putJobContext`, ni en `recordForgeJob`, ni en la caché semántica, ni en disco, ni en logs; `[forge-director]` añade únicamente `hasRef=1|0`.
- Con referencia se omiten **la lectura y la escritura** de la caché semántica (`cacheKey = null`), de modo que no devuelve una tirada previa ni contamina la entrada genérica de esas iniciales.
- `directorContents()` envía a Gemini un array `[{ text }, { inlineData: { mimeType, data } }]`. Recraft sigue recibiendo solo los prompts de texto y su `style_id`; no hay image-to-image ni paso de la imagen al motor raster. El system prompt gana una cláusula que pide extraer solo el ADN formal y estructural (grosor, proporciones, energía del boceto, serifa, equilibrio, estilo de arco o peana), ignorar cualquier inicial ajena, aplicar las iniciales y el remate pedidos, respetar el canon y no calcar marcas registradas ni importar texturas, fotos, 3D o fondos. Si toda la cadena Gemini falla, el respaldo determinista sigue intacto aunque haya imagen.
- Paso 3 (`V3StepStyle`): bloque discreto «Referencia opcional» junto a Ajuste del Maestro, con input de archivo accesible, compresión en cliente por `<canvas>` (lado largo máximo 1024 px, JPEG 0.8, tope 1.5 MB), miniatura con **Quitar referencia**, aviso «Referencia orientativa (trazo, proporciones o boceto propio). Nunca calcamos hierros registrados ni sus letras.» y estado de error en español. `useForgeV3` guarda la referencia fuera del borrador, la envía al API y la revoca/limpia en `reset`, es decir, en «Nuevo diseño» y «Forjar otro hierro».

### Pruebas y compuertas

- `tests/forge-v3-quality.test.ts` (31): ausencia de cruz bajo `CRUZ` como blando (`finial_absent`, score 85) y contradicción real como duro; instrucción con `finialContradiction` y con la exención de arco abierto, media luna y peana de ancla.
- `tests/forge-v3-gate-retry.test.ts` (4): rescate de la mejor lámina fronteriza con las cinco propuestas entregadas y pie de foto «con la cruz arriba».
- `tests/forge-v3-director.test.ts` (31): reglas de proporción, anti-espejo, corona al 20 %, arco simétrico y base de ancla en las cuatro escuelas; pie de foto con cruz; `inlineData` solo a Gemini, `hasRef=1`, cero base64 en el log y respaldo determinista con imagen.
- `tests/forge-v3-sessions.test.ts` (13): `400` por MIME fuera de whitelist, magic bytes falsos y referencia de más de 2 MB; doble forja idéntica con referencia sin caché (10 llamadas a Recraft) y sin base64 en la respuesta ni en los logs.
- **G1:** `npx tsc --noEmit` → `0`; `npm run build` → `0`.
- **G2:** `npx vitest run` → `0` · **33 archivos · 299 pruebas**.
- **G3:** comentarios inline en los siete archivos de producción tocados → sin coincidencias; `<svg`, `<path`, `image/svg+xml` y `dangerouslySetInnerHTML` → sin coincidencias; base64 en logs y patrones de secreto → sin coincidencias. S2.2, Stripe, StepDelivery y la descarga intactos.
- **G4:** no ejecutada: el bloque de referencia añade interfaz y no se revisó en navegador. **G5:** no ejecutada. Sin commit.

```text
## HANDOFF_REPORT
AGENTE: forge-svg-engine + hierro-creative-director + forge-ui-artisan (cierre de motor V3)
SPRINT: 2 · sesión de cierre transversal (sin abrir S2.2)
ESTADO: completado y detenido
RUTAS TOCADAS: src/lib/ai/qualityGate.ts, src/lib/ai/taurineCanon.ts, src/lib/ai/geminiDirector.ts, src/app/api/forge/sessions/route.ts, src/components/forge/v3/useForgeV3.ts, src/components/forge/v3/V3StepStyle.tsx, src/components/forge/v3/ForgeV3Wizard.tsx, tests/forge-v3-quality.test.ts, tests/forge-v3-gate-retry.test.ts, tests/forge-v3-director.test.ts, tests/forge-v3-sessions.test.ts, .agents/state/SPRINT_BOARD.md
CAMBIOS: finialContradiction duro solo ante remate contrario y finialCorrect blando; broken_frame limitado a escudos cerrados deformes y marcos asimétricos; rescate del mejor intento fronterizo tras el reintento único; pie de foto con la cruz arriba; asta escalonada sin espejo, corona al 20 %, arco semicircular simétrico y base de ancla sin barra central; referencia opcional validada (MIME, base64, magic bytes, 2 MB) solo a Gemini como inlineData, sin persistencia, sin logs de base64 y con bypass total de caché; bloque de referencia en el Paso 3 con compresión canvas 1024/0.8/1.5 MB, miniatura y limpieza en reset
CONTRATOS AFECTADOS: `PhaseBBatchResult`, `PhaseBBatchInput` y `QualityPhaseB` intactos; el esquema de visión gana `finialContradiction` opcional; `DirectorInput` gana `referenceImage` opcional y exporta `DirectorReferenceImage`; `ForgeSessionRequest` y `forgeSessionRequestSchema` intactos (el campo se valida aparte); el contrato de la ruta gana el campo opcional; V1 y `?motor=clasico` intactos; Stripe, S2.2, StepDelivery, pgvector y Modal sin tocar
COMPUERTAS: G1=0 G2=0/33 archivos/299 pruebas G3=sin coincidencias G4=no ejecutada G5=no ejecutada
AUTORREVISIÓN: pendiente de G5
DEUDA ABIERTA: commit atómico; todo está cubierto con mocks, sin llamada real a Gemini ni a Recraft; la compresión canvas y el bloque de referencia no se revisaron en navegador; la referencia se reenvía íntegra en cada forja y no se cachea, así que dos tiradas con la misma foto cuestan dos sesiones; el rescate fronterizo no distingue entre un remate ausente y uno levemente desviado, solo entre fronterizo y severo; `finialContradiction` depende de que Vision lo rellene: un modelo que solo devuelva `finialCorrect: false` produce penalización blanda
SIGUIENTE PASO: S2.2 cuando se autorice; antes conviene forjar una vez con clave real y una foto para confirmar `hasRef=1`, `inlineData` aceptado por Gemini y `cached=false`, y revisar el bloque de referencia en 390×844
```

## Corrección de espejo y proporciones del cierre V3 · 4 dic 2026

Estado: **cerrado** con G1, G2 y G3 verdes. No se tocó S2.2, Stripe, StepDelivery, pgvector ni Modal, y no se creó commit. Motivo: el cierre del 3 dic dejó instrucciones de espejo vivas en el asta compartida (`first capital reflected against the second` en `MONOGRAMA`, `HERALDICO` y `GEOMETRICO`, y `mirrored against` en el brief del director), lo que produce letras invertidas justo donde el canon exige lectura estricta; la corona, el arco y la base de ancla tampoco llevaban la escala explícita en la cláusula compacta.

### Anti-espejo real · `src/lib/ai/taurineCanon.ts` y `src/lib/ai/geminiDirector.ts`

- `ARQ_ASTA_COMPARTIDA` de `TRADICIONAL` pasa a `stepped interlocking forged monogram, second capital nesting along the first's diagonal, both facing right, never mirrored, backwards or reversed letters, strictly readable left-to-right`.
- Las variantes de asta de `MONOGRAMA`, `HERALDICO` y `GEOMETRICO` abandonan `first capital reflected against the second on one shared central vertical stem` y describen `second capital nesting along the first's diagonal, both facing right`, conservando su marco propio (escutcheon, aro circular, ninguno).
- En el director se corrigen `ARCHITECTURE_BRIEF.INICIAL_PROTAGONISTA`, el bullet de `ARQ_ASTA_COMPARTIDA` del system prompt, el ejemplo de `weldBlueprint` y los cuatro `SCHOOL_DIRECTIONS` (`shared-stem mirror` → `stepped shared-stem nest`, `mirrored monogram` → `stepped shared-stem monogram`). Ya no queda ninguna instrucción que pida reflejar la primera letra.

### Corona al 20 %, arco simétrico y base de ancla

- Cláusula compacta de la familia coronada: `full-size welded capitals at seventy-five percent of the height beneath a small open three-prong coronet with tiny dots at twenty percent of the monogram height, never oversized, clean base`. El respaldo determinista del remate `CORONA`/`AUTO` usa `crowned by a small open three-prong coronet, tiny dots, twenty percent of the monogram height, never oversized, no cross`.
- Arco: `full-size welded initials centered inside or directly above one symmetrical semicircular forged arch, never a wavy tilde, S-curve, eyebrow wave or lopsided flourish attached to one stem`.
- Base de ancla: `compact welded monogram reading side to side, resting centered atop a symmetrical forged iron anchor hook at the bottom base, never a stacked pair split by a middle dash`. El system prompt añade `unified balanced silhouette` y mantiene la prohibición de dos letras partidas por una barra central.
- Presupuesto: los cinco prompts deterministas de las cuatro escuelas siguen entre 28 y 48 palabras con el ancla de 19 incluida; los slots más ajustados (corona, arco y ancla) quedan exactamente en 48, así que el arco compacto cede `even thickness` al párrafo del system prompt, que conserva la simetría de grosor completa.

### Pruebas y compuertas

- `tests/forge-v3-director.test.ts` (31): la prueba de proporciones exige `never mirrored, backwards or reversed letters`, `twenty percent of the monogram height`, `eyebrow wave`, `attached to one stem`, `side to side` y prohíbe `reflected`, `mirrored against` y `back-to-back`; el bucle por escuela comprueba `nesting along the first's diagonal` y `both facing right` en `MONOGRAMA`, `HERALDICO` y `GEOMETRICO`.
- **G1:** `npx tsc --noEmit` → `0`; `npm run build` → `0`.
- **G2:** `npx vitest run` → `0` · **33 archivos · 299 pruebas**.
- **G3:** comentarios inline en `taurineCanon.ts`, `geminiDirector.ts`, `qualityGate.ts`, la ruta de sesiones, `useForgeV3.ts` y `V3StepStyle.tsx` → sin coincidencias; `<svg`, `<path`, `image/svg+xml` y `dangerouslySetInnerHTML` en los seis archivos → sin coincidencias; `dataBase64` solo aparece como nombre de campo y el único `console.info` del director sigue emitiendo `model/gemini/fallback/source/hasRef/rejected`, sin base64 ni claves.
- **G4:** no ejecutada: el cambio es léxico en prompts, sin efecto de interfaz. **G5:** no ejecutada. Sin commit.

```text
## HANDOFF_REPORT
AGENTE: hierro-creative-director + forge-svg-engine (corrección del cierre V3)
SPRINT: 2 · segunda pasada del cierre transversal (sin abrir S2.2)
ESTADO: completado y detenido
RUTAS TOCADAS: src/lib/ai/taurineCanon.ts, src/lib/ai/geminiDirector.ts, tests/forge-v3-director.test.ts, .agents/state/SPRINT_BOARD.md
CAMBIOS: se elimina todo reflejo o espejo de la primera letra en el asta compartida de las cuatro escuelas y del system prompt; la segunda inicial se encaja escalonada en la diagonal de la primera, ambas mirando a la derecha y con `never mirrored, backwards or reversed letters`; corona con 75 % de altura para las iniciales y 20 % de la altura del monograma para la coroneta, nunca sobredimensionada; arco estrictamente simétrico con prohibición de tilde ondulada, S-curve, ceja y floritura ladeada colgada de un palo; base de ancla con monograma unido en lectura lateral sobre gancho simétrico, sin dos letras partidas por una barra central
CONTRATOS AFECTADOS: `SCHOOL_GEOMETRIES`, `WELD_ARCHITECTURES`, `CROWN_SCALE_GEOMETRY` y los textos del system prompt cambian de redacción, sin cambios de tipo ni de export; `DirectorInput`, `PhaseBBatchResult`, `forgeEventSchema` y `forgeSessionRequestSchema` intactos; V1 y `?motor=clasico` intactos; Stripe, S2.2, StepDelivery, pgvector, Modal y la descarga sin tocar
COMPUERTAS: G1=0 G2=0/33 archivos/299 pruebas G3=sin coincidencias G4=no ejecutada G5=no ejecutada
AUTORREVISIÓN: pendiente de G5
DEUDA ABIERTA: commit atómico; la mejora es léxica, así que una corrida real de Recraft sigue siendo la única prueba de que desaparecen las letras invertidas; el arco determinista cede `even thickness` al system prompt para no romper las 48 palabras; el escalonado diagonal no distingue combinaciones con panza opuesta (por ejemplo `A+V`), donde la diagonal también funciona pero el encaje podría describirse mejor
SIGUIENTE PASO: forjar con clave real un par de iniciales de panza compartida (`P+R`, `B+R`) y revisar que ninguna letra sale invertida ni la corona aplasta el monograma; después S2.2 cuando se autorice
```

## Hierros de una sola letra y rechazo de duplicados · 4 dic 2026

Estado: **cerrado** con G1, G2 y G3 verdes. No se tocó S2.2, Stripe, StepDelivery, pgvector ni Modal, y no se creó commit. Motivo: los logs reales mostraban tres fugas · un hierro de una sola inicial recibía lenguaje plural (`two letters`, `both initials`, `second letter`), el validador del director no frenaba un `GG` cuando el cliente pidió `G`, y Gate B no tenía forma de rechazar una letra duplicada; además el pie de foto seguía diciendo «con la corona arriba» con remate `NINGUNO` y la cadena del director caía al respaldo determinista ante un 503 antes de probar `gemini-flash-lite-latest`.

### Modo de una sola letra

- `taurineCanon.ts` añade `isSingleLetter`, `SINGLE_LETTER_FORBIDDEN_PATTERN`, `letterDuplicationPattern`, `singleLetterBan`, `singleLetterClause`, `singleLetterBlueprint`, `singleLetterReason` y `singleLetterFabrication`. Con una inicial, el ancla pasa a `forged flared-serif capital` y la cláusula obligatoria queda en `exactly one single solitary capital letter "G", never duplicated, never repeated twice, never doubled as "GG"`, seguida de cinco formas minimalistas: monumental, asta prolongada en punta, remate elegido al 20 %, arco simétrico y peana de ancla.
- `describeInitialsAnatomy` devuelve `Inicial única G` y `un solo trazo soldado, sin duplicar la letra` cuando hay una inicial.
- `geminiDirector.ts` recibe `single` en `directorSystem` y sustituye los cinco bullets de arquetipo, la dirección de escuela, el párrafo de composición, el ejemplo de `weldBlueprint` y la frase de proporciones por variantes singulares; `composeDirectorContents` añade el bloque `Single letter mode` con la inicial exacta. `fallbackGeometry`, `fallbackProposal`, `fabricationCheckFor` y `proposalReasonFor` eligen blueprint, pie de foto y comprobación de fabricación singulares.
- El validador `acceptProposal` rechaza `plural_language` cuando un prompt de una inicial contiene `two letters`, `both letters`, `both initials`, `two initials`, `second letter`, `second capital`, `capitals`, `initials`, `pair`, `side-by-side`, `interlocking letters` o `shared stem`, y rechaza `duplicate_letter` cuando repite la letra (`GG`, `G and G`, `G&G`, `G+G`, `G y G`).

### Gate B y remate `NINGUNO`

- `qualityGate.ts` añade `letterDuplicationFree` a `phaseBResponseSchema` y a `PHASE_B_HARD_FLAGS`; la instrucción explica que con una sola inicial solo puede aparecer un glifo `"G"` y que un `GG` o una letra inventada es fallo duro, y en el resto de casos exige que cada inicial aparezca una vez. `verdictForAudit` empuja `duplicate_letter` y `route.ts` lo añade a `SEVERE_GATE_FLAGS`, así que ni el reintento ni el rescate fronterizo pueden salvar un `GG`.
- `FINIAL_EXPECTATION.NONE` aclara que solo contradice `NINGUNO` una corona, coroneta, barra almenada o cruz añadida; un arco estructural abierto o la peana propia del arquetipo nunca son `finial_contradiction`.
- `archetypeLabelFor` titula el arquetipo coronado como **Hierro de forja limpia** y `proposalReasonFor` devuelve **Trazo sobrio de casa ganadera sin remate superior** cuando el remate es `NINGUNO`; con `CRUZ` conserva **Hierro con cruz tradicional** y **Ligadura compacta con la cruz arriba**. La ruta usa `proposalReasonFor` tanto en la forja nueva como en la sesión cacheada.

### Cadena del director

- `DIRECTOR_FALLBACK_CHAIN` queda en `gemini-flash-lite-latest`, `gemini-3.7-flash`, `gemini-3.5-flash`, `gemini-3.5-flash-lite`: un 503 en el modelo primario ya no cae al respaldo determinista antes de probar el lite más reciente.

### Pruebas y compuertas

- `tests/forge-v3-director.test.ts` (32): la nueva prueba de una sola letra verifica cinco prompts distintos con `exactly one single solitary capital letter "G"`, sin lenguaje plural, sin `GG` literal prohibido, entre 28 y 48 palabras, y comprueba que el director rechaza `plural_language` y `duplicate_letter` con los motivos en el log; se actualizan la cadena de respaldo y los dos casos de 503.
- `tests/forge-v3-quality.test.ts` (33): una lámina que repite la letra se marca `duplicate_letter` y no pasa; un arco abierto o una peana bajo `NONE` no marcan `finial_contradiction`; se comprueba que la instrucción de una sola letra incluye `letterDuplicationFree` y el texto exacto del glifo.
- **G1:** `npx tsc --noEmit` → `0`; `npm run build` → `0`. **G2:** `npx vitest run` → `0` · **33 archivos · 302 pruebas**. **G3:** sin comentarios inline, sin `<svg`/`<path` ni `image/svg+xml` en los archivos tocados y sin claves ni base64 en logs. **G4:** no ejecutada: el cambio es léxico y de validación, sin recorrido visual nuevo. **G5:** no ejecutada. Sin commit.

```text
## HANDOFF_REPORT
AGENTE: hierro-creative-director + forge-svg-engine (una sola letra y duplicados)
SPRINT: 2 · tercera pasada del cierre transversal (sin abrir S2.2)
ESTADO: completado y detenido
RUTAS TOCADAS: src/lib/ai/taurineCanon.ts, src/lib/ai/geminiDirector.ts, src/lib/ai/qualityGate.ts, src/app/api/forge/sessions/route.ts, tests/forge-v3-director.test.ts, tests/forge-v3-quality.test.ts, .agents/state/SPRINT_BOARD.md
CAMBIOS: modo estricto de una sola letra con cláusula `exactly one single solitary capital letter "G", never duplicated, never repeated twice, never doubled as "GG"` en los cinco prompts deterministas y en el system prompt; validador del director que rechaza lenguaje plural (`plural_language`) y letra duplicada (`duplicate_letter`); Gate B rechaza `duplicate_letter` como defecto severo y aclara que un arco abierto o la peana del arquetipo no son contradicción de remate; el remate `NINGUNO` deja de titular «Hierro coronado» y de decir «con la corona arriba»; `gemini-flash-lite-latest` pasa a ser el segundo modelo de la cadena del director
CONTRATOS AFECTADOS: nuevos exports `isSingleLetter`, `SINGLE_LETTER_FORBIDDEN_PATTERN`, `letterDuplicationPattern`, `singleLetterBan`, `singleLetterClause`, `singleLetterBlueprint`, `singleLetterReason`, `singleLetterFabrication`, `proposalReasonFor` y `singleLetterFabrication`; `qualityPhaseBSchema` gana `letterDuplicationFree` opcional y `PhaseBBatchInput` sigue igual; `forgeEventSchema`, `forgeSessionRequestSchema` y `DirectorInput` intactos; V1 y `?motor=clasico` intactos; Stripe, S2.2, StepDelivery, pgvector, Modal y la descarga sin tocar
COMPUERTAS: G1=0 G2=0/33 archivos/302 pruebas G3=sin coincidencias G4=no ejecutada G5=no ejecutada
AUTORREVISIÓN: pendiente de G5
DEUDA ABIERTA: commit atómico; la mejora es léxica y de validación, así que una forja real con clave sigue siendo la única prueba de que el modelo dibuja una sola letra; el bullet de fabricación singular no distingue combinaciones de dos letras y la comprobación de Gate B sigue siendo una auditoría de visión, no una medición geométrica del glifo
SIGUIENTE PASO: forjar con clave real un hierro de una sola letra (`G`, `R`, `Ñ`) y confirmar que no aparece duplicado y que el pie de foto no habla de corona; después revisar en `390x844` el Paso 3 con referencia y abrir S2.2 cuando se autorice
```

## Sello por escuela en hierros de una sola letra · 4 dic 2026

Estado: **cerrado** con G1, G2 y G3 verdes. No se tocó Gate B, S2.2, Stripe ni UI, y no se creó commit. Motivo: el modo de una sola letra había aplanado las cuatro escuelas en una plantilla minimalista idéntica (`forged flared-serif capital` + cinco slots comunes), así que `TRADICIONAL`, `MONOGRAMA`, `HERALDICO` y `GEOMETRICO` perdían su sello tipográfico en cuanto el cliente pedía una sola inicial.

### Ancla y cinco arquetipos por escuela · `src/lib/ai/taurineCanon.ts`

- `SINGLE_SCHOOL_ANCHOR_LEADS` da ancla propia a cada escuela: `heavy hand-forged flared serif` en `TRADICIONAL`, `ultra-minimalist refined serif` en `MONOGRAMA`, `solemn lapidary Roman` en `HERALDICO` y `monoline angular` en `GEOMETRICO`; el ancla de dos iniciales sigue intacta (`forged flared-serif capitals`).
- `SINGLE_SCHOOL_FORMS` y `SINGLE_SCHOOL_FINIAL_FORMS` definen los cinco arquetipos por escuela: `TRADICIONAL` usa puntas acampanadas/cola de milano, asta de candela, corona al 20 %, curva de estribo y pie de horquilla; `MONOGRAMA` usa letra monumental pura, corte geométrico sutil, remate mínimo, arco fino abierto y base lineal; `HERALDICO` usa letra lapidaria, losange, pedestal ceremonial, cartela de doble trazo y pie de blasón; `GEOMETRICO` usa letra angular pura, chaflán a 45°, remate geométrico, círculo monolínea y hexágono angular.
- `singleLetterClause`, `singleLetterBlueprint`, `singleLetterReason`, `singleLetterFabrication` y `proposalReasonFor` reciben la escuela: el plano de soldadura y el pie de foto llevan prefijo propio (`Forja andaluza recia`, `Sello minimalista de trazo limpio`, `Blasón noble de letra lapidaria`, `Construcción geométrica monolínea`) y el remate elegido se mantiene en el slot coronado.
- La cláusula obligatoria sigue en `exactly one single solitary capital letter "G", never duplicated, never repeated twice, never doubled as "GG"` para las cuatro escuelas, y todos los prompts deterministas de una letra quedan entre 28 y 48 palabras.

### Director · `src/lib/ai/geminiDirector.ts` y `src/app/api/forge/sessions/route.ts`

- `SINGLE_ARCHETYPE_LINES` pasa a `Record<SchoolV3, string>` con los cinco arquetipos propios de cada escuela, y `SINGLE_SCHOOL_DIRECTIONS` describe el carácter real de cada una: fragua andaluza, minimalismo de alta joyería, blasón lapidario y monolínea angular.
- El bloque de cinco propuestas y `SINGLE_ARCHITECTURE_BRIEF` dejan de hablar de siluetas minimalistas comunes y pasan a `silhouettes of that one solitary capital in this school's own register`.
- `styleAnchor(initials, school)`, `withCrossFinial`, `ensureStyleAnchor`, `assembleFallback` y `fallbackProposal` pasan la escuela; la ruta propaga `request.school` a `proposalReasonFor` en la forja nueva y en la sesión cacheada.

### Pruebas y compuertas

- `tests/forge-v3-director.test.ts` (33): nueva prueba `conserva el sello tipográfico de cada escuela con una sola letra` que forja `G` en las cuatro escuelas, exige cinco prompts y cinco planos distintos por escuela, marcadores propios (`hand-forged`/`split serifs`/`candela`, `minimalist`/`hairline`, `heraldic`/`lapidary`/`escutcheon`, `monoline`/`angular`), cero lenguaje plural, `never doubled as "GG"`, `<= 48` palabras y ningún prompt compartido entre escuelas.
- **G1:** `npx tsc --noEmit` → `0`; `npm run build` → `0`. **G2:** `npx vitest run` → `0` · **33 archivos · 303 pruebas**. **G3:** sin comentarios inline, sin `<svg`/`<path`/`image/svg+xml` y sin claves nuevas en `taurineCanon.ts`, `geminiDirector.ts`, la ruta y las pruebas. **G4:** no ejecutada: el cambio es de copy y validación, sin recorrido visual nuevo. **G5:** no ejecutada. Sin commit.

```text
## HANDOFF_REPORT
AGENTE: hierro-creative-director + forge-svg-engine (sello por escuela en una sola letra)
SPRINT: 2 · cuarta pasada del cierre transversal (sin abrir S2.2)
ESTADO: completado y detenido
RUTAS TOCADAS: src/lib/ai/taurineCanon.ts, src/lib/ai/geminiDirector.ts, src/app/api/forge/sessions/route.ts, tests/forge-v3-director.test.ts, .agents/state/SPRINT_BOARD.md
CAMBIOS: el modo de una sola letra deja de aplanar las cuatro escuelas; `TRADICIONAL` conserva fragua andaluza (puntas acampanadas, asta de candela, estribo y horquilla), `MONOGRAMA` el minimalismo de sello de lujo (trazo hairline, base lineal, arco oval), `HERALDICO` el blasón lapidario (escutcheon, losange, cartela, pie de blasón) y `GEOMETRICO` la monolínea angular (45°, círculo, hexágono); ancla, cinco arquetipos, plano de soldadura y pie de foto son por escuela, con la cláusula anti-duplicado intacta y <= 48 palabras
CONTRATOS AFECTADOS: `styleAnchor(initials, school)`, `singleLetterClause`, `singleLetterBlueprint`, `singleLetterReason`, `singleLetterFabrication` y `proposalReasonFor` ganan el parámetro de escuela con valor por defecto; `SINGLE_LETTER_FORBIDDEN_PATTERN`, `letterDuplicationPattern` y `singleLetterBan` intactos; `DirectorInput`, `PhaseBBatchResult`, `forgeEventSchema` y `forgeSessionRequestSchema` sin cambios; Gate B, V1, `?motor=clasico`, Stripe, S2.2, StepDelivery, pgvector, Modal y la UI sin tocar
COMPUERTAS: G1=0 G2=0/33 archivos/303 pruebas G3=sin coincidencias G4=no ejecutada G5=no ejecutada
AUTORREVISIÓN: pendiente de G5
DEUDA ABIERTA: commit atómico; la mejora es léxica, así que una forja real por escuela sigue siendo la única prueba de que el modelo respeta el sello; la fabricación singular solo distingue por escuela, no por arquetipo; el límite de 48 palabras deja poco margen en `TRADICIONAL` (ancla de 22)
SIGUIENTE PASO: forjar con clave real una `G` en `TRADICIONAL` y otra en `GEOMETRICO` para confirmar que no se parecen entre sí; después revisar `390x844` y abrir S2.2 cuando se autorice
```

## Refinamiento de dirección artística y elegancia ecuestre · 4 dic 2026

Estado: **cerrado** con G1, G2 y G3 verdes. No se tocó Gate B (`qualityGate.ts`), S2.2, Stripe ni UI, y no se creó commit. Motivo: aunque el motor era estable, el vocabulario heredado de forja rústica inducía puntas bifurcadas tipo runa, letras retorcidas al intentar fusionarlas con arcos pegados o bases apiladas con barra horizontal y gancho invertido.

### Purga léxica y registro clásico · `src/lib/ai/taurineCanon.ts` y `src/lib/ai/geminiDirector.ts`

- Se eliminan de los descriptores y respaldos positivos `split serifs`, `forked`, `fishtail`, `swallowtail`, `spurs`, `hand-forged rough`, `notched`, `anchor-hook`, `anchor hook`, `dovetail split points` y `stacked vertically` (e igualmente `"vertical apilada"` / `"iniciales apiladas"` de pies de foto y planos de soldadura).
- `SOLID_COMPOSITION_BANS`, `CANON_PROMPT_BANS`, `CANON_BLACKLIST` y `directorSystem` añaden el veto explícito contra puntas bifurcadas y estética rúnica/tribal (`no forked tips, no split Y-shaped serifs, no runic/tribal spikes, no distorted or amputated letterforms`).
- Los anclajes y direcciones de escuela adoptan registro de elegancia ecuestre y sastrería/guarnicionería española: `TRADICIONAL` (romana ganadera clásica de Jerez/Sevilla con serifas acampanadas elegantes), `MONOGRAMA` (alta joyería y sello editorial fluido), `HERALDICO` (capital lapidaria romana con encuadres finos) y `GEOMETRICO` (monolínea arquitectónica pura).

### Anatomía sagrada, regla de «1 solo gesto» y rediseño de Slots 3 y 4

- El system prompt y los respaldos deterministas fijan la anatomía intacta de las letras (prohibido doblar, amputar o enroscar el asta) y el presupuesto de 28–48 palabras en todas las escuelas y en modo 1 letra (`<= 48` palabras, sin duplicación ni lenguaje plural).
- **Slots 0–2:** `ARQ_ASTA_COMPARTIDA` pasa a eje natural sutil sin forzar el trazo; `ARQ_MONOGRAMA_ENLAZADO` pasa a sello ecuestre con un único cruce armónico; `ARQ_CORONA_GANADERA` mantiene iniciales monumentales con remate fino al 20 % flotando con respiro (o trazo puro con `NONE`), preservando `CRUZ`, `CORONA` y `NONE`.
- **Slot 3 (`ARQ_ARCO_FORJA`):** se convierte en **Hierro en herradura clásica** — iniciales limpias e intactas centradas con respiro dentro de una herradura abierta clásica simétrica, sin retorcer ni fusionar las letras.
- **Slot 4 (`ARQ_SELLO_ANCLA`):** prohíbe el apilado vertical y el gancho de ancla invertido; pasa a **Hierro con media luna** (`clientReasonEs` sin `"vertical apilada"`): lectura horizontal natural asentada con aire sobre una fina media luna ascendente simétrica debajo.

### Pruebas y compuertas

- `tests/forge-v3-director.test.ts` y `tests/forge-v3-canon.test.ts` actualizadas al nuevo vocabulario elegante, comprobando el bloqueo de `split serifs`, `forked tips`, `runic`, `anchor-hook` y `stacked vertically`, el rango 28–48 palabras en las cuatro escuelas (2+ y 1 letra) y las etiquetas refinadas.
- **G1:** `npx tsc --noEmit` → `0`; `npm run build` → `0`. **G2:** `npx vitest run` → `0`. **G3:** cero comentarios inline, cero fugas SVG y cero secretos nuevos en `taurineCanon.ts`, `geminiDirector.ts` y pruebas.

```text
## HANDOFF_REPORT
AGENTE: hierro-creative-director + forge-svg-engine
SPRINT: 2 · refinamiento de dirección artística (sin abrir S2.2)
ESTADO: completado y detenido
RUTAS TOCADAS: src/lib/ai/taurineCanon.ts, src/lib/ai/geminiDirector.ts, tests/forge-v3-director.test.ts, tests/forge-v3-canon.test.ts, .agents/state/SPRINT_BOARD.md
CAMBIOS: purga de split serifs/forked/dovetail/spurs/anchor-hook/stacked vertically; veto anti-runas y anatomía sagrada en directorSystem y SOLID_COMPOSITION_BANS; tipografía ecuestre y sastrería española por escuela; Slot 3 herradura abierta con respiro y Slot 4 lectura horizontal sobre media luna ascendente simétrica; modo 1 letra y jerarquía CRUZ/CORONA/NONE intactos en <= 48 palabras
CONTRATOS AFECTADOS: archetypeLabelFor devuelve "Hierro en herradura clásica" y "Hierro con media luna" (y "Hierro de trazo puro" con NONE); clientReasonEs y weldBlueprint actualizados sin "vertical apilada"; Gate B, S2.2, Stripe y UI sin tocar
COMPUERTAS: G1=0 G2=0 G3=limpio G4=no ejecutada G5=sin commit
AUTORREVISIÓN: aprobada para dirección de prompts
DEUDA ABIERTA: commit atómico cuando se autorice; validar visualmente con Recraft real las 5 láminas en TRADICIONAL y las 4 escuelas
SIGUIENTE PASO: probar generación real en /forjar sobre iniciales de prueba (p. ej. AB, JG, G) para contrastar las 5 nuevas composiciones
```

## Especificación Técnica y Morfológica del Hierro Ganadero Español · 4 dic 2026

Estado: **cerrado** con G1, G2 y G3 verdes. Sin tocar S2.2, Stripe, StepDelivery ni UI de `/forjar`, y sin crear commit.

### Bloque 1 · `src/lib/ai/taurineCanon.ts`
- **Tolerancias del Perfil Unificado Multiuso:** `minStrokeRatio` calibrado a `0.058` en perfil equilibrado y `0.065` en perfil unificado multiuso (ventana `0.065–0.078`, punto dulce `0.070`), `minClearanceMultiplier` a `1.50` global y `1.80` en `FORJA_FISICA`, más `ELEMENT_PROPORTIONS` canónico (corona `24%–32%`, perlas `1.35×–1.65×`, aire `10%–14%` o soldada `0%`, media luna/estribo `18%–26%` soldada `0%`, ancla `26%–35%`, herradura/omega/cartela `145%–165%` con apertura `>=35%`/`>=18%`, faja `14%–24%`).
- **Matriz ortogonal 4×5 y purga 100 % positiva:** eliminado `COLUMNA_APILADA`/`CIFRA_APILADA` (sustituido por `SOPORTE_ANCLA` y mapeado `ORTHOGONAL_ARCHETYPE_SLOTS`), purgadas todas las cláusulas negativas de `CANON_DIRECTIVES`, `styleAnchor`, `WELD_ARCHITECTURES`, `SCHOOL_GEOMETRIES`, `SINGLE_SCHOOL_FORMS`, `SINGLE_SCHOOL_FINIAL_FORMS` y `CROSS_FINIAL_*`, garantizando **0 % palabras negativas** y **28–48 palabras** en doble conteo (espacios y separación por guiones) con vocabulario positivo `RECRAFT_V4_POSITIVE_VOCABULARY`.

### Bloque 2 · `src/lib/ai/geminiDirector.ts`
- **Matriz alfabética completa (27 letras `A–Z, Ñ`):** implementadas `ANATOMY_FAMILIES`, las 7 soluciones para recta/diagonal + curva sin asta (`MS, AS, RS, PS, CM, AM, OM, GS`), reglas de `Ñ`, letras repetidas, diagonales (`AV`), asta+diagonal (`MV`), gancho (`RJ`), 10 transformaciones para inicial única y tríos panorámicos `1.35:1–1.55:1`.
- **Director y validadores:** `DIRECTOR_TEMPERATURE` ajustada a `0.25` conservando la cadena de modelos actual y el soporte `referenceImage` multimodal; añadidos `hyphenWordCount`, rechazo `negative_word_priming` y rechazo `western_or_corporate` en `acceptProposal`, junto a ejemplos positivos V4 en `directorSystem`.

### Bloque 3 · `src/lib/ai/qualityGate.ts` y `src/app/api/forge/sessions/route.ts`
- **Gate A y Gate B endurecidos:** exclusión de micro-perlas de corona `<2%` de tinta en el cálculo de varianza de Fase A y adición en Fase B de `lettersIntact`, `curvesUnpierced`, `ornamentsIntegrated` y `forgeableGeometry` (manteniendo `maxOutputTokens: 512`, modelo `gemini-3.5-flash-lite` y rescate únicamente de fallos no severos).
- **Severidad en `sessions/route.ts`:** `amputated_or_stacked_letter` y `pierced_curve` bloqueados en `SEVERE_GATE_FLAGS`; `ornament_disconnected_or_off_canon` y `unforgeable_micro_geometry` en `BORDERLINE_GATE_FLAGS`; reintentos positivos `retryPromptFor` y `SEMANTIC_CACHE_VERSION` subida a `2`.

### Bloque 4 · Recraft V4 y `scripts/setup-recraft-styles-v4.mjs`
- Verificado `src/lib/ai/recraftV4Client.ts` (`style_match: "precise"`, `controls` `#000000`/`#FFFFFF`, sin `negative_prompt` ni `text_layout`).
- Añadidos filtros `SCHOOL_EXCLUSION_PATTERNS` en `scripts/setup-recraft-styles-v4.mjs` para excluir escudos cerrados gruesos en `heraldico` y monogramas apilados/espejados en `monograma` (sin ejecutar contra la API).

### Bloque 5 · Pruebas y compuertas
- **G1:** `npx tsc --noEmit` → `0`; `npm run build` → `0`.
- **G2:** `npx vitest run` → `0` · **34 archivos · 320 pruebas** (`tests/forge-v3-canon.test.ts`, `tests/forge-v3-director.test.ts`, `tests/forge-v3-quality.test.ts`, `tests/forge-v3-gate-retry.test.ts` ampliadas).
- **G3:** `comments=0`, `leaks=0` (`<svg`/`<path`/`image/svg+xml`/`dangerouslySetInnerHTML`), `secrets=0`.

```text
## HANDOFF_REPORT
AGENTE: hierro-creative-director + forge-svg-engine + forge-qa-guard
SPRINT: 2 · implementación integral especificación morfológica V3
ESTADO: completado y detenido (sin git commit por regla de alcance)
RUTAS TOCADAS: src/lib/ai/taurineCanon.ts, src/lib/ai/geminiDirector.ts, src/lib/ai/qualityGate.ts, src/app/api/forge/sessions/route.ts, src/lib/forge/semanticCache.ts, scripts/setup-recraft-styles-v4.mjs, tests/forge-v3-canon.test.ts, tests/forge-v3-director.test.ts, tests/forge-v3-quality.test.ts, tests/forge-v3-gate-retry.test.ts, .agents/state/SPRINT_BOARD.md
CAMBIOS: tolerancias 0.058/0.065 y holgura 1.50/1.80; matriz ortogonal 4x5 sin COLUMNA/CIFRA_APILADA; matriz 27 letras A-Z y Ñ con 7 soluciones de herrero y 10 transformaciones de 1 letra; purga total de palabras negativas en prompts Recraft V4 (doble conteo 28-48); temperature 0.25 conservando cadena Gemini y referenceImage; Gate B ampliado con lettersIntact, curvesUnpierced, ornamentsIntegrated y forgeableGeometry; filtros de exclusión en setup-recraft-styles-v4.mjs
CONTRATOS AFECTADOS: V3_ARCHETYPES y UI /forjar sin cambios rotos; ORTHOGONAL_ARCHETYPE_SLOTS añadido en canon; FORGEABILITY_THRESHOLDS y SEMANTIC_CACHE_VERSION=2 actualizados; phaseBResponseSchema añade 4 booleanos opcionales compatibles hacia atrás
COMPUERTAS: G1=0 G2=0/34 archivos/320 pruebas G3=comments:0,leaks:0,secrets:0 G4=no ejecutada G5=no ejecutada (sin commit)
AUTORREVISIÓN: aprobada sobre canon, director, gate y script de estilos
DEUDA ABIERTA: commit atómico cuando se autorice; regenerar style_id en producción con setup-recraft-styles-v4.mjs cuando se quiera refrescar muestras visuales
SIGUIENTE PASO: revisar el diff local y validar en producción tras autorizar commit/deploy sobre MS, AV, RJ, R, B y ÑR
```

### Sprint 2.5 — Paso 2: Escaparate de Taller (Vía 1 coste 0,00 € · sin commit para revisión visual)

- **Estado:** completado localmente (sin `git commit`, pendiente de revisión visual).
- **Motor cliente Canvas 2D (`MaterialShowcaseCanvas.tsx` + `materialScenes.ts`):** 6 modos canónicos (`tecnica`, `forja` fría/brasa, `capote` 4 rasos × 3 hilos con desplazamiento textil, `cuero` bajorrelieve con halo térmico, `sello` oro/plata con recorte estricto ovalado, `cancela` chapa cortada con sombra solar direccional), extracción de relieve por luminancia filtrando la marca de agua (`extractIronWeightFromLuminance`), foco de luz interactivo con puntero, lupa 2× y reestampado de marca de agua en canvas final.
- **Bases vírgenes de estudio:** 5 texturas `1024×1024` WebP generadas en `public/mockups/{forja,capote,cuero,sello,cancela}.webp`.
- **Story 9:16 por material (`storyCard.ts` + `/api/forge/story/[renderId]`):** composición `1080×1920` en servidor con `sharp` mediante `?material=tecnica|forja|brasa|capote|cuero|sello|cancela` y parámetros opcionales `satin`, `thread`, `metal`.
- **Apertura inteligente y copy:** `defaultMaterialForProfile` según Paso 1 y reemplazo del mensaje de error `"Recraft no ha devuelto las láminas..."` por `"La fragua no ha devuelto las láminas..."` en `src/app/api/forge/sessions/route.ts` y `src/app/api/generate/route.ts`.

```text
## HANDOFF_REPORT
AGENTE: forge-ui-artisan + forge-svg-engine + forge-qa-guard
SPRINT: 2.5 · Escaparate de Taller (Vía 1)
ESTADO: completado localmente sin git commit (listo para revisión visual)
RUTAS TOCADAS: public/mockups/{forja,capote,cuero,sello,cancela}.webp, src/lib/forge/materialScenes.ts, src/components/forge/v3/MaterialShowcaseCanvas.tsx, src/components/forge/v3/V3StepWorld.tsx, src/components/forge/v3/ForgeV3Wizard.tsx, src/lib/forge/storyCard.ts, src/app/api/forge/story/[renderId]/route.ts, src/app/api/forge/sessions/route.ts, src/app/api/generate/route.ts, tests/forge-v3-material-scenes.test.ts, tests/forge-v3-story.test.ts, .agents/state/SPRINT_BOARD.md
CAMBIOS: 6 vistas interactivas Canvas 2D con mapa de normales PBR sin Three.js; apertura inteligente por perfil; Story 9:16 servidor por material con sharp; filtro de luminancia anti-extrusión de marca de agua; mensaje de error sin mención a Recraft
CONTRATOS AFECTADOS: V3StepWorld recibe profile y useCase desde ForgeV3Wizard; GET /api/forge/story/[renderId] y renderStoryCard aceptan parámetros opcionales manteniendo compatibilidad total sin query params
COMPUERTAS: G1=0 G2=0/35 archivos/326 pruebas G3=comments:0,leaks:0,secrets:0 G4=pendiente de revisión visual local G5=pendiente de commit tras revisión
SIGUIENTE PASO: levantar servidor local y revisar visualmente las 6 vistas y la Story 9:16 antes de autorizar commit/push
```

### Sprint 2.6 & S2.2 · Escaparate PBR Estudio Real, Director Creativo a Medida y Monetización Stripe (10 dic 2026)

- **Estado:** completado localmente sin `git commit` ni `git push`.
- **Oleada 1 (Escaparate PBR + `HERALDICO` + copy de taller):**
  - `src/lib/forge/materialScenes.ts` y `src/components/forge/v3/MaterialShowcaseCanvas.tsx`: 8 vistas reales a escala (`tecnica`, `lamina`, `cuero`, `cancela`, `polo`, `capote`, `forja`, `sello`), bordado orientado por distancia interna + gradiente Sobel `(gx, gy)` perpendicular al trazo y micro-oclusión `1–2 px`, *debossing* real sin sombra exterior, brillo especular *hot-foil* interactivo y máscara filtrada por luminancia sin extruir la marca de agua.
  - `scripts/generate-mockup-bases.mjs` (sin ejecutar) y `src/lib/forge/storyCard.ts` sincronizados con `lamina` y `polo`.
  - `src/components/forge/v3/V3StepStyle.tsx`: copy artesanal natural sin jerga interna y fila visible de 5 remates (`Auto`, `Sin remate`, `Corona`, `Cruz`, `Media luna`) manteniendo compatibilidad API/DB.
  - `src/lib/ai/recraftV4Client.ts`, `src/lib/ai/taurineCanon.ts`, `src/lib/ai/geminiDirector.ts`, `src/lib/forge/semanticCache.ts`, `src/app/api/forge/sessions/route.ts`: `style_match: "flexible"`, `DIRECTOR_TEMPERATURE = 0.7`, `SEMANTIC_CACHE_VERSION = 6`, ancla positiva comprimida, `HERALDICO` exento salvo en `ARQ_ARCO_FORJA`, guardia anti-clonado en lote (`duplicate_frame`, `duplicate_crescent`, `clonal_overlap` Jaccard `<= 0.55`), prioridad a `blacksmithNote`, `explorationSeed` en `fresh: true` y títulos personalizados en español; conservando cadena Gemini, `referenceImage`, Gate B paralelo y 0 % palabras negativas.
- **Oleada 2 (Monetización S2.2 + Pipeline S2.1):**
  - `src/lib/stripe/catalog.ts`: 3 SKUs (`PACK_DIGITAL` 1400, `PACK_TALLER` 2400, `PACK_CASA` 4400) con overrides por variables de entorno (`STRIPE_PRICE_*_CENTS` y alias `STRIPE_PRICE_PACK_*_CENTS`).
  - `src/lib/stripe/client.ts` y `src/app/api/checkout/route.ts`: validación servidor de `forgeSessionId`/`renderId` vía `getJobContext`/`getPersistedRenderInfo`, importe exclusivo de `catalog.ts` y soporte `card` + `bizum` condicionado a `STRIPE_ENABLE_BIZUM=1` con fallback automático a `card`.
  - `src/app/api/webhooks/stripe/route.ts`, `src/lib/stripe/fulfilment.ts`, `src/lib/stripe/zip.ts`, `src/lib/email/templates.ts`: verificación `stripe-signature`, idempotencia ante eventos repetidos, token HMAC firmado y correo por SKU.
  - `src/app/api/descarga/[token]/route.ts`, `src/app/descarga/[token]/page.tsx`, `src/components/forge/v3/ForgeV3Wizard.tsx`, `src/components/forge/v3/V3StepWorld.tsx`: bloque editorial **Desbloquear archivos de taller** en `/forjar`, página de descarga con inventario real por SKU + estado pendiente con refresco y ZIP dinámico S2.1 desde `readMasterPng`/`getRender` con lote completo y vistas HD en `PACK_CASA`.
- **Variables de entorno requeridas en `.env.local` y Vercel (Stripe / Bizum / S3):**
  - Stripe y Bizum: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_ENABLE_BIZUM` (`"1"` en producción con Bizum activado o `"0"` por defecto), `STRIPE_PRICE_DIGITAL_CENTS` (`1400`), `STRIPE_PRICE_TALLER_CENTS` (`2400`), `STRIPE_PRICE_CASA_CENTS` (`4400`), `DOWNLOAD_TOKEN_SECRET`, `NEXT_PUBLIC_SITE_URL`.
  - Almacenamiento S3/R2 de maestros PNG (`masterStore`): `MASTER_STORE_ENDPOINT`, `MASTER_STORE_BUCKET`, `MASTER_STORE_REGION` (`auto`), `MASTER_STORE_ACCESS_KEY_ID`, `MASTER_STORE_SECRET_ACCESS_KEY`, y opcional `MASTER_STORE_LOCAL_DIR` en local.

```text
## HANDOFF_REPORT
AGENTE: forge-ui-artisan + forge-svg-engine + forge-payments-ops + forge-qa-guard
SPRINT: 2.6 & S2.2 · Escaparate PBR, Director Creativo a Medida y Monetización Stripe
ESTADO: completado localmente sin git commit ni git push
RUTAS TOCADAS: .env.example, src/types/forge.ts, src/lib/ai/{recraftV4Client,taurineCanon,geminiDirector}.ts, src/lib/forge/{materialScenes,storyCard,semanticCache,forgePersistence}.ts, src/lib/stripe/{catalog,client,fulfilment,zip}.ts, src/lib/email/templates.ts, src/app/api/{checkout/route,webhooks/stripe/route,descarga/[token]/route,forge/sessions/route}.ts, src/app/descarga/[token]/page.tsx, src/components/forge/v3/{ForgeV3Wizard,V3StepStyle,V3StepWorld,MaterialShowcaseCanvas}.tsx, scripts/generate-mockup-bases.mjs, tests/{forge-v3-recraft,forge-v3-canon,forge-v3-director,forge-v3-cache,forge-v3-material-scenes,forge-v3-story,s2-checkout-v3}.test.ts, .agents/state/SPRINT_BOARD.md
CAMBIOS: escaparate PBR 8 modos a escala real; Director creativo con style_match=flexible, temperature=0.70, cache v6 y guardia anti-clonado; copy de taller y 5 remates visibles en V3StepStyle; catalogo S2.2 (14/24/44 EUR), checkout Stripe + Bizum opcional con fallback, webhook idempotente, descarga ZIP S2.1 por SKU y panel editorial de desbloqueo en V3StepWorld
CONTRATOS AFECTADOS: catalog.ts añade CommercialSku y precios por env; checkout V3 añade branch {forgeSessionId, renderId, sku, email?}; descarga V3 construye ZIP con buildV3DeliveryZip según SKU; SEMANTIC_CACHE_VERSION=6; V3_ARCHETYPES y cadena Gemini sin cambios de contrato rotos
COMPUERTAS: G1=0 (npx tsc --noEmit && npm run build -> 0) G2=0 (36 archivos / 336 pruebas verdes) G3=comments:0,leaks:0,secrets:0 (20 archivos src/ auditados) G4=omitida (sin playwright en proyecto) G5=sin commit por regla de alcance
SIGUIENTE PASO: revisar visualmente en /forjar y /descarga/[token], ejecutar scripts/generate-mockup-bases.mjs si se desean nuevas bases fotográficas y autorizar commit/deploy tras configurar env vars en Vercel
```

## Deuda y riesgos registrados

- `src/app/api/generate` y `src/lib/forge-engine` siguen siendo el motor V1; el flujo V3 no los usa. Retirarlos exige migrar pruebas y entrega premium.
- El raster maestro ya tiene driver S3/R2 y fallback local, pero producción sigue sin `MASTER_STORE_*` configurado: en Vercel el maestro no persiste hasta configurarlo, y la entrega V3 aún debe resolver `renderId` desde el pedido (S2.2). El contexto de job y las previews siguen viviendo 600 s en Redis o en memoria de proceso.
- El fallback en memoria está anclado en `globalThis`, pero sigue siendo de una sola instancia: en Vercel multi-instancia se exige Upstash configurado para que preview, refine y story vean el mismo job.
- La caché semántica solo aplica con `blacksmithNote` vacía y no incluye `useCase` en la clave (la clave es la fijada por especificación).
- El Kill Switch se lee de `SystemSwitch` (`forge.kill_switch`) además de `FORGE_KILL_SWITCH`; cualquier fallo de base de datos degrada a inactivo, nunca bloquea la fragua.
- G4 se ejecutó con Playwright + Chrome real porque `browser-use` no está instalado. `playwright-core` se instaló con `--no-save`: no figura en `package.json` ni en el lockfile y hay que reinstalarlo para repetir el recorrido. El camino de reconexión por polling no se forzó en G4 porque el stream SSE no se cortó; queda cubierto por revisión de código, no por ejecución.
- `artifacts/g4/` contiene la evidencia del recorrido y está sin seguimiento; conviene ignorarlo o versionarlo de forma explícita en el commit de G5.
- `RECRAFT_API_BASE_URL` debe quedar vacío en producción. Solo existe para apuntar a `scripts/recraft-stub.mjs` en QA.
- Decisión de estética: wizard editorial claro (coherencia con landings V1), ritual oscuro `#0C0B0A` + bronce `#C89B63`. Si el cliente quiere oscuro integral en `/forjar`, es un cambio de tokens, no de flujo.
- Sin GSAP ni Radix: el acordeón usa `<details>` nativo y las animaciones CSS/Canvas respetan `prefers-reduced-motion`. `pdf-lib`, `svgo` y `@neplex/vectorizer` ya entraron en S2.1; solo `ogl` sigue pendiente para el Sprint 3.
- El director creativo ya emite contornos finos heráldicos y geométricos solo en `HERALDICO` y `GEOMETRICO`; `TRADICIONAL` y `MONOGRAMA` siguen sin marco. `frameAllowedFor` permanece en el canon y probado. La validación de esos contornos es léxica y de tinta plana, no una comprobación geométrica real del trazo.
- `clientReasonEs` se calcula y se muestra en `V3StepWorld`, pero todavía no se persiste en `AiTelemetry`; la telemetría actual solo registra modelo y recuentos por consola del servidor.
- La validación anti-clon es léxica (firma por arquitectura, patrón lado a lado y arco único), no una comparación de similitud de imagen; el Quality Gate sigue siendo la red final.
