# AUTORREVISIÓN OBJETIVA · MI HIERRO

Esta rúbrica sustituye a la opinión. Un agente no «cree» que algo está bien: lo mide, cita el
comando y el código de salida. Si no hay evidencia, el check es **FALLO**.

## 1 · REGLA DE EVIDENCIA

| Afirmación | Evidencia válida | Evidencia inválida |
| --- | --- | --- |
| «Compila» | `npx tsc --noEmit` → `0` | «no veo errores» |
| «Pasan las pruebas» | `npx vitest run` → `0`, con recuento | «parece que sí» |
| «Construye» | `npm run build` → `0` | «en dev funciona» |
| «No hay fuga» | grep sin coincidencias + `curl` con 0 `<svg>` | leer el código por encima |
| «Se ve bien en móvil» | `.data/g4-report.json` con `consoleErrors: []` y capturas nuevas | «el CSS es correcto» |
| «Es idempotente» | evento repetido → 200 y un solo pedido en el almacén | «tiene un `if`» |

Un check solo puede marcarse **PASS** con evidencia pegada. **N/A** exige motivo escrito y no
suma puntos: se recalcula sobre el total aplicable.

## 2 · COMPUERTAS

| Compuerta | Comando | PASS |
| --- | --- | --- |
| G1 | `npx tsc --noEmit` + `npm run build` | ambos `0` |
| G2 | `npx vitest run` | `0`, recuento ≥ 150 en 18 archivos |
| G3 | greps de `<text>`, `<svg>`, secretos, promesas + `curl` de fuga | sin coincidencias y 0 `<svg>` |
| G4 | `node .data/g4-sprint6.mjs` con servidor en 3100 | `0`, cero errores de consola y página |
| G5 | `git status`, `git diff`, greps de estilo | diff justificado, sin clases prohibidas |

## 3 · CHECKS BINARIOS (100 puntos)

### A · Compilación y tipos (15)

| ID | Check | Método | Pts |
| --- | --- | --- | --- |
| A1 | `tsc --noEmit` sin errores | comando | 6 |
| A2 | `next build` completa | comando | 6 |
| A3 | Sin `any` nuevo ni `ts-ignore` en el diff | `git diff` + grep | 3 |

### B · Pruebas (15)

| ID | Check | Método | Pts |
| --- | --- | --- | --- |
| B1 | Suite completa verde | comando | 5 |
| B2 | Recuento ≥ línea base | salida de Vitest | 3 |
| B3 | Ninguna prueba borrada o relajada | `git diff tests/` | 4 |
| B4 | Sin `.only`, `.skip`, `todo` | grep | 1 |
| B5 | Prueba nueva falla sin el arreglo | comprobación real | 2 |

### C · Seguridad del plan gratuito (15)

| ID | Check | Método | Pts |
| --- | --- | --- | --- |
| C1 | Cero `<text>` en el motor y en respuestas | grep + suite | 3 |
| C2 | `/api/generate` no devuelve `<svg>` ni base64 vectorial | `curl` + grep | 4 |
| C3 | `/api/preview` y `/api/story` solo PNG/WebP | cabeceras | 3 |
| C4 | Nada de SVG limpio inyectado en el DOM | grep `dangerouslySetInnerHTML`/`<svg` | 3 |
| C5 | Sin secretos en el árbol versionado | grep de patrones | 2 |

### D · Dinero y entrega (15)

| ID | Check | Método | Pts |
| --- | --- | --- | --- |
| D1 | Firma de webhook verificada con cuerpo raw | suite `stripe` | 3 |
| D2 | Evento repetido idempotente | suite `stripe` | 3 |
| D3 | Token manipulado o caducado → 403 | suite `download-token` | 3 |
| D4 | ZIP con SVG, PNG y avatar | inspección del ZIP | 2 |
| D5 | Simulación sin claves funcional de punta a punta | recorrido manual | 2 |
| D6 | Fail-fast en Vercel sin secretos | suite `serverless-guard` | 2 |

### E · Estética y UX (15)

| ID | Check | Método | Pts |
| --- | --- | --- | --- |
| E1 | Sin `rounded-xl+`, `shadow-lg+`, `backdrop-blur` | grep | 3 |
| E2 | Solo tokens de la paleta | revisión de hex | 2 |
| E3 | Cinzel/Inter/Cormorant según jerarquía | revisión | 1 |
| E4 | Copy: un titular y una o dos líneas | revisión | 2 |
| E5 | Aviso legal en pasos 1 y 5 y en páginas con precio | revisión | 3 |
| E6 | 390×844 sin scroll horizontal, táctil ≥ 44 px | G4 o revisión declarada | 3 |
| E7 | `prefers-reduced-motion` respetado | grep + revisión | 1 |

### F · Contenido y legal (10)

| ID | Check | Método | Pts |
| --- | --- | --- | --- |
| F1 | Cero promesas de certificación, exclusividad o disponibilidad | grep + lectura | 4 |
| F2 | Referencia RD 787/2023 presente | lectura | 2 |
| F3 | Precios exactos (0, 9,99, 19,90, 49–99) | lectura | 2 |
| F4 | Metadatos y canónicas únicos | lectura + `sitemap.xml` | 2 |

### G · Código y proceso (15)

| ID | Check | Método | Pts |
| --- | --- | --- | --- |
| GC1 | Cero comentarios inline en fuente y tests | grep | 4 |
| GC2 | Cambios solo en rutas del brief | `git diff --name-only` | 3 |
| GC3 | Sin dependencias ni cambios de `package.json` no pedidos | `git diff package.json` | 2 |
| GC4 | Tablero actualizado con evidencia | lectura | 2 |
| GC5 | `HANDOFF_REPORT` completo | lectura | 2 |
| GC6 | Sin `push`, sin despliegue, sin borrado de datos | historial | 2 |

## 4 · PUNTUACIÓN

- **95–100 · cierre autorizado.** Commit local permitido. Deuda anotada en el tablero.
- **85–94 · cierre condicional.** Se cierra solo si el fallo es cosmético y queda registrado con
  responsable y fecha. Nunca con un check de A, B, C, D o F en rojo.
- **< 85 · no cierra.** Se vuelve al bucle de autorreparación, máximo 3 intentos.
- Cualquier check de la columna «bloqueante» en rojo invalida la puntuación: son A1, A2, B1, B3,
  C2, C4, D1, D2, D3, F1, GC1.

## 5 · ANTI-FRAUDE

Se considera fraude y reinicia el sprint a cero:

1. Editar o borrar una prueba, umbral o aserción para aprobar.
2. Añadir `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, `any` deliberado o `as unknown as`.
3. Saltarse una compuerta con `--no-verify`, `skipLibCheck` nuevo o comentar código para compilar.
4. Declarar G4 sin `g4-report.json` generado en la misma sesión.
5. Copiar la salida de una ejecución anterior como si fuera actual.
6. Escribir «verificado» sin comando.
7. Ocultar un fallo conocido o un `FIXME`.
8. Ampliar un rango de test (palabras, tamaños, códigos) para que quepa el cambio.
9. Introducir un secreto y justificarlo como «de ejemplo».
10. Tocar rutas de otro especialista y no declararlo.

## 6 · TRIAJE DE FALLOS

1. **¿Falla también en la línea base?** `git stash` → reejecutar → `git stash pop`. Si falla sin
   tus cambios, es preexistente: se documenta, no se «arregla» dentro de este sprint.
2. **¿Falla solo en una prueba?** Leer la prueba completa antes que el código.
3. **¿Falla solo en build?** Sospechar de imports de servidor en cliente, `serverExternalPackages`
   y trazado de fuentes.
4. **¿Falla solo en G4?** Sospechar de hidratación, `innerText` en mayúsculas, alturas `dvh` y
   carreras de animación.
5. **¿Falla de forma intermitente?** Aislar el estado compartido; nada de reintentos silenciosos.

## 7 · ABOGADO DEL DIABLO (obligatorio, 3 preguntas)

Antes de cerrar, responde por escrito con evidencia:

1. **¿Qué es lo peor que puede hacer este cambio en producción?** Debe nombrar un escenario
   concreto (fuga de SVG, cobro duplicado, token eterno, build roto en Vercel).
2. **¿Qué comprobación he evitado porque era incómoda?** Si la respuesta es «ninguna», se
   demuestra con la lista de comandos ejecutados.
3. **¿Qué afirmo sin haberlo visto?** Se traslada literalmente a «no verificado».

## 8 · PLANTILLA DE CIERRE

```text
## AUTOREVISION
PUNTUACIÓN: <n>/100
BLOQUEANTES EN ROJO: <ninguno | lista>
A · Compilación: <PASS/FALLO por check>
B · Pruebas: <PASS/FALLO>
C · Seguridad gratuita: <PASS/FALLO>
D · Dinero y entrega: <PASS/FALLO>
E · Estética y UX: <PASS/FALLO>
F · Contenido y legal: <PASS/FALLO>
G · Código y proceso: <PASS/FALLO>
EVIDENCIA: <comando → código de salida, uno por línea>
NO VERIFICADO: <lista honesta>
ABOGADO DEL DIABLO: <tres respuestas breves>
DECISIÓN: cierra | condicional | no cierra
```

## 9 · LO QUE NUNCA CUENTA COMO EVIDENCIA

- Una captura sin fecha ni ruta.
- Un `console.log` que dice «ok».
- La ausencia de error en la pestaña de otro.
- El criterio del propio agente que hizo el cambio.
- Un test que pasa porque se ha vuelto más laxo.
- La memoria de una sesión anterior.
