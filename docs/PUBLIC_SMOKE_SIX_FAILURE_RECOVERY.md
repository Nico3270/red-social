# Public smoke: recuperación de seis escenarios

Estado: **MYCKEO_PUBLIC_SMOKE_CI_FULL_GREEN_READY_FOR_REVIEW**. GO local para revisar/integrar la corrección CI: seis escenarios individuales y tres suites completas sin retries aprobados. GitHub Actions pendiente de ejecución real tras publicar con autorización; no se afirma verde remoto.

## Reconciliación y conservación

Rama inicial `fix/public-smoke-ci-isolation-20261130`, HEAD `c759015`, Git limpio. `main`, `origin/main` y remoto se verificaron en `8c99f978fff86454f47e6b93c3113e7efb8c6f8e`. El commit anterior contiene exclusivamente aislamiento, pruebas y documentación; no cambia `src/` ni Prisma schema/migraciones.

Se preservaron 127 archivos anteriores, con hashes SHA-256, en `/home/nico/myckeo-evidence/public-smoke-recovery-20261201/baseline`. Después se usó `git worktree move` para trasladar el worktree completo desde `/tmp/myckeo-public-smoke-ci-20261130` hasta `/home/nico/worktrees/myckeo-public-smoke-ci-20261130`. Rama, HEAD, estado Git y evidencias se conservaron. No se borraron informes anteriores ni se alteraron otros servidores/worktrees.

## Matriz de causa raíz

Se inspeccionaron los seis PNG, JSON de resultados, contextos de error, eventos/DOM/red/sesión de las seis trazas ZIP y logs. Las seis sesiones fueron HTTP 200 con cuerpo `null`: visitante anónimo. No hubo respuestas de red fallidas ni errores de consola en esos escenarios. Cuatro trazas contienen una advertencia de Next Image sobre el posicionamiento del placeholder; se registra, pero no explica las acciones/localizadores fallidos.

Clasificación: **B en los seis casos**. No se atribuye un fallo a una assertion antigua solo por el mensaje final: las trazas muestran los controles y efectos actuales; el código de la aplicación publicado en `8c99f97` confirma su contrato. Los cambios de UI proceden de `2c8aa1e` (perfil aprobado), no de la infraestructura CI. No se necesita consultar ni escribir producción.

| Caso y ubicación anterior | Acción/assertion anterior | Resultado real y causa | Contrato actualizado |
| --- | --- | --- | --- |
| S1. renderiza la guía, muestra resultados y puede llevar a Productos — `business-guide.spec.ts:5` | Esperar preset 0 «Ver catálogo» y resultados intermedios. | B. El CTA principal abre el catálogo directamente; los presets curados están en el panel secundario de atajos. | CTA principal e historial; abrir atajos, elegir populares, comprobar una recomendación real y navegar al inventario. |
| S2. permite pasar de un grupo al catálogo completo y volver sin errores de auth ni reinicios — `catalog-groups.spec.ts:76` | Pulsar el botón exacto «Ver todo». | B. «Todo» elimina la selección; los grupos conservan el catálogo completo y priorizan sus productos. | Comprobar «Todo», URL, selección, orden del segundo grupo, productos sin grupo, recarga, detalle y navegación atrás/adelante. |
| S3. muestra CTAs y permite abrir el flujo básico de carrito — `product-detail.spec.ts:5` | Pulsar carrito y esperar modal/confirmación. | B. Los productos simples disponibles se agregan directamente; el detalle con variantes conserva un modal real. | Comprobar línea directa con cantidad/precio exactos, ausencia de modal, enlace WhatsApp sintético y persistencia tras recarga. |
| S4. mantiene navegación premium pero usa la experiencia base del catálogo — `restaurant-premium.spec.ts:28` | Pulsar «Productos», después esperar selector de variantes. | B. La pestaña es «Menú» y el inventario es la vista inicial. Una única variante activa queda preseleccionada en las tarjetas. | Comprobar Menú inicial, transición Inicio/Menú, selección de grupo, enlace de contacto y carrito con variante/precio correctos. |
| S5. puede volver del grupo al catálogo completo y regresar sin errores de auth — `restaurant-premium.spec.ts:92` | Esperar/pulsar «Ver todo el catálogo». | B. RestaurantGroupNav utiliza «Todo» para borrar la selección conservando el inventario. | Comprobar «Todo», URL/selección, subgrupo y orden, productos sin grupo, recarga, detalle e historial. |
| S6. conserva la sección activa al volver desde el detalle — `traditional-profile.spec.ts:25` | Pulsar el chip de sección sin abrir el filtro. | B. «Tipo de producto» es un panel details cerrado; Camisas es válido y está oculto inicialmente. | Abrir el panel, seleccionar Camisas, comprobar selección y URLs de sección/detalle/retorno, incluidos atrás y adelante. |

## Evidencia individual anterior

El JSON [de auditoría](qa/public-smoke-six-failure-recovery-20261201.json) conserva acciones exactas de Playwright, fixture de cada caso, URL, sesión, consola/red y rutas válidas de todos los adjuntos.

### S1: renderiza la guía, muestra resultados y puede llevar a Productos

- Ubicación: `e2e/smoke/business-guide.spec.ts:5`.
- URL: `http://127.0.0.1:3217/perfil/smoke-traditional`.
- Fixture: `smoke-traditional`, producto `smoke-product-traditional-0`.
- Código publicado: `BusinessGuideSection.tsx:255; BusinessGuideEntry.tsx:340,350`.
- [Captura](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/baseline/test-results/playwright/business-guide-Guía-públic-6540d--y-puede-llevar-a-Productos-chromium/test-failed-1.png), [trace](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/baseline/test-results/playwright/business-guide-Guía-públic-6540d--y-puede-llevar-a-Productos-chromium/trace.zip), [contexto completo](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/baseline/test-results/playwright/business-guide-Guía-públic-6540d--y-puede-llevar-a-Productos-chromium/error-context.md).

### S2: permite pasar de un grupo al catálogo completo y volver sin errores de auth ni reinicios

- Ubicación: `e2e/smoke/catalog-groups.spec.ts:76`.
- URL: `http://127.0.0.1:3217/perfil/smoke-catalog-groups-no-restaurante?tab=productos&group=principal`.
- Fixture: `smoke-catalog-groups-no-restaurante`, producto `smoke-product-catalog-0`.
- Código publicado: `CatalogGroupsPublicView.tsx:294; SectionFilterBar.tsx:366`.
- [Captura](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/baseline/test-results/playwright/catalog-groups-Deep-links--1ac16-rrores-de-auth-ni-reinicios-chromium/test-failed-1.png), [trace](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/baseline/test-results/playwright/catalog-groups-Deep-links--1ac16-rrores-de-auth-ni-reinicios-chromium/trace.zip), [contexto completo](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/baseline/test-results/playwright/catalog-groups-Deep-links--1ac16-rrores-de-auth-ni-reinicios-chromium/error-context.md).

### S3: muestra CTAs y permite abrir el flujo básico de carrito

- Ubicación: `e2e/smoke/product-detail.spec.ts:5`.
- URL: `http://127.0.0.1:3217/producto/smoke-product-traditional-0`.
- Fixture: `smoke-traditional`, producto `smoke-product-traditional-0`.
- Código publicado: `DetallesProducto.tsx:200`.
- [Captura](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/baseline/test-results/playwright/product-detail-Detalle-de--cb12e--el-flujo-básico-de-carrito-chromium/test-failed-1.png), [trace](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/baseline/test-results/playwright/product-detail-Detalle-de--cb12e--el-flujo-básico-de-carrito-chromium/trace.zip), [contexto completo](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/baseline/test-results/playwright/product-detail-Detalle-de--cb12e--el-flujo-básico-de-carrito-chromium/error-context.md).

### S4: mantiene navegación premium pero usa la experiencia base del catálogo

- Ubicación: `e2e/smoke/restaurant-premium.spec.ts:28`.
- URL: `http://127.0.0.1:3217/perfil/smoke-restaurant`.
- Fixture: `smoke-restaurant`, producto `smoke-product-restaurant-0`.
- Código publicado: `PerfilUsuarioHeader.tsx:192,783; ProductCard.tsx:163,595`.
- [Captura](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/baseline/test-results/playwright/restaurant-premium-Perfil--c95b5-periencia-base-del-catálogo-chromium/test-failed-1.png), [trace](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/baseline/test-results/playwright/restaurant-premium-Perfil--c95b5-periencia-base-del-catálogo-chromium/trace.zip), [contexto completo](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/baseline/test-results/playwright/restaurant-premium-Perfil--c95b5-periencia-base-del-catálogo-chromium/error-context.md).

### S5: puede volver del grupo al catálogo completo y regresar sin errores de auth

- Ubicación: `e2e/smoke/restaurant-premium.spec.ts:92`.
- URL: `http://127.0.0.1:3217/perfil/smoke-restaurant?tab=productos&group=principal`.
- Fixture: `smoke-restaurant`, producto `smoke-product-restaurant-0`.
- Código publicado: `RestaurantGroupNav.tsx:71; RestaurantCatalogView.tsx:290`.
- [Captura](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/baseline/test-results/playwright/restaurant-premium-Perfil--e795f-egresar-sin-errores-de-auth-chromium/test-failed-1.png), [trace](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/baseline/test-results/playwright/restaurant-premium-Perfil--e795f-egresar-sin-errores-de-auth-chromium/trace.zip), [contexto completo](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/baseline/test-results/playwright/restaurant-premium-Perfil--e795f-egresar-sin-errores-de-auth-chromium/error-context.md).

### S6: conserva la sección activa al volver desde el detalle

- Ubicación: `e2e/smoke/traditional-profile.spec.ts:25`.
- URL: `http://127.0.0.1:3217/perfil/smoke-traditional?tab=productos`.
- Fixture: `smoke-traditional`, producto `smoke-product-traditional-0`.
- Código publicado: `SectionFilterBar.tsx:380`.
- [Captura](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/baseline/test-results/playwright/traditional-profile-Perfil-29040--al-volver-desde-el-detalle-chromium/test-failed-1.png), [trace](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/baseline/test-results/playwright/traditional-profile-Perfil-29040--al-volver-desde-el-detalle-chromium/trace.zip), [contexto completo](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/baseline/test-results/playwright/traditional-profile-Perfil-29040--al-volver-desde-el-detalle-chromium/error-context.md).

## Preparación repetible y límites de seguridad

El dataset funcional conserva tres negocios, siete productos, seis grupos y una variante. Se completan IDs deterministas de relaciones/opción y metadatos del segundo grupo en el manifiesto; no se añaden negocios reales ni se cambian estados para acomodar assertions.

La primera carga es transaccional. Una segunda carga verifica identidad y una huella de todas las tablas públicas y no realiza escrituras. Datos alterados, nuevas filas, constancia ausente o de otra base/ejecución se rechazan. La huella completa incluye timestamps para detectar cualquier escritura entre pruebas; otra huella semántica excluye solamente `createdAt`, `updatedAt` y `ultimaActividad` para comparar bases nuevas.

Se conservan las 16 protecciones de c759015 y se añaden regresiones de reutilización/huellas y aceptación de resultados. CI exige exactamente 14 aprobadas, cero omitidas, fallos o flaky; dos retries no convierten una prueba inestable en aceptada. No hay mocks de las rutas o funcionalidad pública, `test.skip`, `test.fixme`, esperas fijas ni aumentos de timeout/retries.

`db push` sigue preparándose únicamente en PostgreSQL 16 temporal verificado y vacío. Esto valida el esquema actual, **no** el historial de migraciones, que contiene una normalización histórica dependiente de cuatro usuarios comerciales. No se ejecutan migraciones/seeds sobre servicios reales.

## Verificación ampliada: resultado intermedio conservado

Las seis ejecuciones individuales finalizaron con una aprobada cada una, sin retries, omitidas ni flaky. La primera suite completa con caché Next vacía y `--trace=on` produjo **13 PASS, 1 FAIL, 0 SKIPPED, 0 FLAKY**, salida 1. Se detuvo el controlador antes de iniciar las repeticiones 2 y 3: este resultado no cumple aceptación. Evidencia íntegra en `/home/nico/myckeo-evidence/public-smoke-recovery-20261201/full-1`.

La assertion ampliada de S2 detectó, después de `goBack()` desde el detalle secundario, URL y selección del grupo correctas pero orden base de productos. La traza muestra solicitudes Server Action abortadas al navegar y una petición todavía pendiente al agotar la assertion; no se elimina esa comprobación ni se incrementa su timeout. El escenario equivalente de restaurante pasó en 40,9 s. Se contrasta el servidor `next dev` con una compilación local/`next start` para determinar si el problema corresponde al entorno de compilación o a la aplicación. La configuración final compila antes de probar y utiliza `next start`: los seis casos y tres suites completas pasan con las mismas assertions y límites. Se clasifica este hallazgo adicional como C (servidor de desarrollo/configuración E2E); no se encontró un defecto funcional confirmado que requiriera cambios en `src/`.

Se usa la [guía E2E oficial de Next.js](https://nextjs.org/docs/app/guides/testing/playwright), que recomienda probar la aplicación compilada con `next build` y `next start`; Playwright puede gestionar el proceso mediante [webServer](https://playwright.dev/docs/test-webserver). Ningún cambio se publica ni despliega por preparar esa compilación local.

La compilación optimizada terminó correctamente, sin modificar `src/`, esquema ni migraciones. Su reutilización del bootstrap posterior mantuvo la huella completa intacta. El build registra un warning de lint preexistente en `src/app/activar/ActivationBootstrap.test.tsx:347` (`_body` sin usar), más avisos de Upstash sin configurar; no se proporcionan credenciales de Redis y no es necesario para estas rutas públicas. El lint focalizado de todos los archivos de smoke/scripts pasa con `--max-warnings 0`.

El escenario ampliado del catálogo pasa en modo compilado en 9,4 s con las mismas assertions y límites. La guía pasa en 5,3 s frente a 24 s en desarrollo. El workflow y el runner local ahora compilan antes de Playwright e inician `next start`; los procesos reciben una lista cerrada de variables con claves sintéticas para módulos evaluados al compilar. Dos regresiones demuestran el descarte de credenciales de la terminal y el rechazo previo de conexiones ausentes/no autorizadas. La aceptación posterior se basa en las tres suites completas indicadas abajo, con entradas de código idénticas y cero retries.

## Ejecuciones individuales en modo compilado

Se ejecutó cada uno de los seis casos con `--retries=0 --trace=on`, un servidor propio por invocación y la misma base sintética, verificando su huella entre casos. No se reutilizó estado de navegador. Los seis informes nativos indican una aprobada, cero fallos/omitidas/flaky y sesión HTTP 200/null.

| Caso | Tiempo del caso | Informe HTML |
| --- | ---: | --- |
| S1 Guía | 5,3 s | [informe](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/production-individual-1-guide/playwright-report/index.html) |
| S2 Catálogo/historial | 9,4 s | [informe](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/production-individual-2-catalog/playwright-report/index.html) |
| S3 Producto/carrito | 10,0 s | [informe](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/production-individual-3-product/playwright-report/index.html) |
| S4 Restaurante | 9,2 s | [informe](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/production-individual-4-restaurant/playwright-report/index.html) |
| S5 Menú/historial | 15,2 s | [informe](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/production-individual-5-menu/playwright-report/index.html) |
| S6 Sección/historial | 10,4 s | [informe](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/production-individual-6-section/playwright-report/index.html) |

El controlador experimental terminó con señal 143 después de archivar el sexto resultado nativo con salida 0 y antes de su comprobación final. La causa de esa señal no está determinada; no se contabiliza como una suite completa aceptada. Se verificó después la huella íntegra sin cambios, con salida 0, y se eliminó exclusivamente su contenedor, comprobando que el puerto de aplicación estaba cerrado. Se conserva la incidencia, el log de postverificación y el recibo `production-individual-cleanup.json`. El controlador de las tres suites completas usa una sesión de proceso independiente y valida cada cierre.

## Archivos del cambio

Los archivos siguientes pertenecen a esta recuperación; el esquema, migraciones, dependencias y `src/` permanecen intactos.

```text
.github/workflows/smoke-tests.yml
SMOKE_TESTS_READINESS.md
docs/PUBLIC_SMOKE_SIX_FAILURE_RECOVERY.md
docs/qa/public-smoke-six-failure-recovery-20261201.json
e2e/smoke/business-guide.spec.ts
e2e/smoke/catalog-groups.spec.ts
e2e/smoke/generate-fixtures.ts
e2e/smoke/global-setup.ts
e2e/smoke/isolation-contract.spec.ts
e2e/smoke/lib/catalog-flow.ts
e2e/smoke/lib/fixtures.ts
e2e/smoke/lib/public-flow.ts
e2e/smoke/lib/public-test.ts
e2e/smoke/lib/session-observer.ts
e2e/smoke/product-detail.spec.ts
e2e/smoke/restaurant-premium.spec.ts
e2e/smoke/seed-isolated.ts
e2e/smoke/traditional-profile.spec.ts
package.json
playwright.config.ts
scripts/build-smoke-app.mjs
scripts/run-isolated-smoke.sh
scripts/run-public-smoke.mjs
scripts/smoke-fixture-state.mjs
scripts/smoke-fixture-state.test.mjs
scripts/smoke-process-env.mjs
scripts/smoke-process-env.test.mjs
scripts/smoke-results.mjs
scripts/smoke-results.test.mjs
```

## Verificación posterior en GitHub Actions

No se ha publicado esta rama, creado un PR remoto, hecho merge ni desplegado. No se modificaron secrets ni configuración remota. La arquitectura del workflow se revisó con `actionlint` y el fallo real del experimento en desarrollo devolvió salida 1 conservando informes; eso no sustituye una ejecución del workflow en GitHub.

Después de una autorización posterior para publicar la rama:

1. Publicar el commit revisado y abrir su PR, o ejecutar `workflow_dispatch` sobre esa referencia publicada. El workflow también se activa con push a main cuando el cambio llegue por el proceso de integración aprobado.
2. Comprobar que el run corresponde al SHA revisado y que `Public smoke` usa su PostgreSQL 16 nativo, URL sintética y marcador del propio `run_id/run_attempt`. No añadir secretos de base de datos.
3. Revisar instalación, guardas, esquema aislado, doble bootstrap, typecheck, build, Chromium, Playwright y huella posterior. El job debe concluir success únicamente con 14 aprobadas, cero omitidas, fallos o flaky. La configuración mantiene dos retries, pero un caso recuperado se rechaza por el wrapper.
4. Descargar el artefacto y comprobar HTML/JSON, trazas de fallos si existen, capturas/diagnósticos por caso y manifiestos. `if: always()` conserva la publicación incluso con fallo de Playwright; no hay `continue-on-error`. Comprobar el teardown del servicio hospedado al terminar.

Hasta completar esos pasos no se afirma que GitHub Actions esté verde. `db push` tampoco valida el replay de migraciones ni autoriza un despliegue de base de datos.

## Tres ejecuciones completas de aceptación

Cada ciclo utilizó PostgreSQL nuevo, identidad SQL verificada, credenciales sintéticas, almacenamiento tmpfs sin volúmenes persistentes, puerto de base dinámico en loopback, caché `.next` vacía, compilación nueva y proceso de aplicación nuevo. La base y el navegador no se compartieron entre ciclos. `--retries=0 --trace=on`, un worker; no se cambiaron código, timeouts ni assertions entre ciclos.

| Ciclo | Inicio UTC de Playwright | Duración Playwright | PASS | FAIL | SKIPPED | FLAKY | Informe |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | 2026-12-01T19:03:47.317Z | 170.8 s | 14 | 0 | 0 | 0 | [HTML](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/production-full-1/playwright-report/index.html) / [JSON](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/production-full-1/test-results/playwright/results.json) |
| 2 | 2026-12-01T19:16:56.519Z | 132.7 s | 14 | 0 | 0 | 0 | [HTML](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/production-full-2/playwright-report/index.html) / [JSON](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/production-full-2/test-results/playwright/results.json) |
| 3 | 2026-12-01T19:27:38.172Z | 131.3 s | 14 | 0 | 0 | 0 | [HTML](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/production-full-3/playwright-report/index.html) / [JSON](/home/nico/myckeo-evidence/public-smoke-recovery-20261201/production-full-3/test-results/playwright/results.json) |

Matriz antes/después: S1–S6 pasan de FAIL en el baseline (8 aprobadas/6 fallidas) a PASS individual y PASS en cada uno de los tres ciclos. Las otras ocho pruebas conservan su cobertura. La suite final suma **42 aprobadas, cero fallidas, omitidas o flaky**, con un único resultado nativo aprobado por caso. Los 42 diagnósticos confirman HTTP 200/null, cero solicitudes de sesión pendientes/fallidas y ausencia de errores JavaScript/consola/5xx. Capturas y trazas están adjuntas en cada HTML y sus hashes fueron verificados.

## Identidad, datos y limpieza

| Ciclo | Base | Usuario | Marcador | PostgreSQL | Limpieza |
| --- | --- | --- | --- | --- | --- |
| 1 | `myckeo_smoke_1796151227139772_1` | `smoke_ci` | `myckeo-public-smoke:1796151227139772:1` | 16.16 (Debian 16.16-1.pgdg13+1) | Contenedor eliminado, puerto app cerrado |
| 2 | `myckeo_smoke_1796152005146741_1` | `smoke_ci` | `myckeo-public-smoke:1796152005146741:1` | 16.16 (Debian 16.16-1.pgdg13+1) | Contenedor eliminado, puerto app cerrado |
| 3 | `myckeo_smoke_1796152755153589_1` | `smoke_ci` | `myckeo-public-smoke:1796152755153589:1` | 16.16 (Debian 16.16-1.pgdg13+1) | Contenedor eliminado, puerto app cerrado |

La huella semántica de los tres datasets es idéntica: `9b696832ccdc186151ee374038148bd920afb700effb83360c4f8777086e956a`. Dentro de cada ciclo la huella íntegra, incluidos timestamps, coincide al crear, reutilizar antes de Playwright y reutilizar después. No hay duplicados ni contaminación: tres usuarios/negocios, siete productos/imágenes, seis grupos, una variante, cero órdenes. El generador no corrige ni borra silenciosamente datos divergentes: los rechaza.

## Seguridad y comprobaciones finales

- Guardas originales: **16/16 PASS**, sin modificar sus archivos ni el preparador de esquema.
- Regresiones nuevas: **14/14 PASS** (5 de huellas/reutilización, 7 de aceptación real de resultados, 2 de entorno de procesos).
- Cuatro rechazos reales de entrypoints build/runner: URL ausente o sintética no autorizada, salida 1 y sin revelar el sentinel ni la URL; se rechazan antes de conectar. Las guardas originales cubren además bootstrap/esquema, conexiones remotas, identidad y errores redactados.
- Typecheck PASS; lint focalizado de todos los archivos afectados de smoke/scripts PASS con `--max-warnings 0`; `actionlint` 1.7.12, sintaxis Bash y `git diff --check` PASS. Los tres builds completos comprobaron tipos/lint y terminaron correctamente. Se conserva el warning preexistente de `_body` en el test de activación y los avisos de Redis sin configurar; no se tocó esa funcionalidad.
- El experimento fallido real devolvió salida 1 y produjo HTML/JSON/captura/trace; el workflow mantiene propagación del fallo, sin `continue-on-error`, y publicación `always()` de artefactos. No se ejecutó todavía su upload en GitHub.
- Los 127 artefactos anteriores se conservan byte a byte. La revisión final no tiene cambios en `src/`, esquema, migraciones ni lockfile; no hay rama funcional adicional porque no se confirmó un defecto de aplicación.

## Evidencias, revisión y límites

El directorio estable `/home/nico/myckeo-evidence/public-smoke-recovery-20261201` contiene baseline, intentos de diagnóstico, seis ejecuciones individuales finales, tres suites completas, logs y recibos de limpieza. Ver `production-three-full-runs.json`, `verified-42-case-diagnostics.json`, `runtime-versions.json`, `entrypoint-rejections.json`, `security-recovery-final.log`, `regressions-recovery-final.log` y `lint-production-readiness.log`. Cada archivo de aceptación conserva hashes de las entradas de ejecución; el recibo externo `review-receipt.json` relaciona esos bytes con el commit final. Los informes se generaron antes de crear el commit, por lo que su metadata de HEAD conserva el commit padre c759015.

Worktree estable: `/home/nico/worktrees/myckeo-public-smoke-ci-20261130`. Rama: `fix/public-smoke-ci-isolation-20261130`. El commit final y estado limpio se entregan en el recibo y la respuesta final. `main`/`origin/main`, la rama excluida y los otros worktrees/servidores se conservan. No se consultaron ni modificaron datos/credenciales productivos, secrets remotos o producción Vercel. No se hizo push, merge ni despliegue.

**GO para revisión/integración de esta corrección CI localmente validada.** La activación efectiva queda pendiente del run real de GitHub descrito arriba. Límites: `db push` no prueba el historial de migraciones; estas 14 pruebas usan Chromium de escritorio y cubren la superficie pública y carrito local, sin certificar checkout, autenticación privada u otros módulos. La señal 143 del controlador experimental se conserva como incidencia de orquestación de causa no determinada; los tres ciclos de aceptación completos concluyeron con salida 0 y limpieza verificada.
