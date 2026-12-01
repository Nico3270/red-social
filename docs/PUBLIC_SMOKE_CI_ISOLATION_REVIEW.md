# Revisión de Public smoke CI aislada

Estado: aislamiento preparado para revisión; NO-GO de integración/activación mientras existan fallos públicos. No se ha ejecutado el workflow corregido en GitHub.

## Causa y riesgos

El run 46565188951 sobre main 8c99f978fff86454f47e6b93c3113e7efb8c6f8e terminó con `DATABASE_URL` vacío. El workflow anterior resolvía `secrets.SMOKE_DATABASE_URL || secrets.DATABASE_URL`; ambos valores fueron vacíos en el job inspeccionado. Esto demuestra ausencia efectiva en ese contexto, no permite determinar desde los logs si cada secreto está sin configurar o no está disponible por política. Los cinco runs consultados fallaron.

Agregar una URL no solucionaba la suite: faltaba preparar esquema y taxonomía; el generador seleccionaba negocios comerciales tradicionales/restaurantes y solo creaba un catálogo genérico. Además, actualizaba propietarios y negocios, hacía upserts de relaciones/grupos/productos y `deleteMany` de imágenes. Podía incluso refrescar su negocio namespaced aunque el flag de bootstrap estuviera desactivado. El fallback productivo hacía esas escrituras especialmente peligrosas.

Las migraciones tampoco son un bootstrap vacío válido: la normalización histórica 20260815163831 exige exactamente cuatro usuarios comerciales. Se verificó el fallo P3018/P0001 en un contenedor temporal y se destruyó ese contenedor. El esquema actual sí se creó con Prisma 6.18.0 en PostgreSQL 16.16. `db push` queda encapsulado detrás de verificación de identidad y ausencia de tablas; no certifica migraciones históricas.

## Arquitectura y alcance

Servicio PostgreSQL 16 por job, base por run/attempt, usuario/contraseña sintéticos, puerto loopback y `tmpfs`. Un marcador ligado a la ejecución, nombre, rol y versión deben coincidir antes del esquema y del bootstrap. Se rechazan URLs remotas/locales compartidas y parámetros de conexión adicionales antes de abrir la conexión. No se cargan `.env`, no hay fallback productivo, secretos de aplicación, `pull_request_target` ni `continue-on-error`.

Se conservaron los 11 casos y todas sus aserciones. Su único cambio es importar la fixture Playwright que bloquea solicitudes de navegador fuera del origen local. Se añadieron tres casos de contrato: recursos/sesión/WhatsApp sin envío y carrito persistido con/sin variantes. Los nuevos casos usan el flujo actual de carrito y rechazan cookies mediante la UI real; no reemplazan ni convierten en aprobadas las expectativas originales de modal/guía/navegación.

No se editaron archivos `src/`, schema Prisma ni migraciones. No se modificaron feeds, Perfil Premium, SEO V1, negocios comerciales, Vercel, la rama protegida ni otros servidores/worktrees. Se importó únicamente la taxonomía estática ya usada por filtros y deep links.

## Archivos

- `.github/workflows/smoke-tests.yml`: servicio aislado, verificaciones, esquema, suite y artefactos/limpieza incluso en fallo.
- `scripts/smoke-database-safety.mjs`, su test y `prepare-smoke-database.mjs`: puerta de identidad fail-closed, rechazo preconexión y esquema vacío.
- `scripts/run-isolated-smoke.sh`: reproducción local con contenedor nuevo y `trap` de limpieza.
- `scripts/run-public-smoke.mjs`, `package.json`, `playwright.config.ts`: versiones, arranque propio, propagación del fallo, rechazo de omisiones e informes HTML/JSON.
- `scripts/check-env.mjs`: smoke explícito sin leer `.env`; otros modos conservan su comportamiento.
- `e2e/smoke/seed-isolated.ts`, `generate-fixtures.ts`, `lib/fixtures.ts`: tres perfiles completos, taxonomía válida y manifiesto por ejecución.
- `e2e/smoke/lib/public-test.ts`, cinco specs originales: bloqueo de tráfico externo sin cambiar aserciones.
- `e2e/smoke/isolation-contract.spec.ts`: comprobaciones adicionales solicitadas.
- `.gitignore` y retirada de `e2e/smoke/.generated/fixtures.json` del índice: sin manifiestos de datos persistentes; el lector en runtime evita depender del JSON para typecheck/build habituales.
- `docs/PILOT_RUNBOOK.md` y `docs/PILOT_EXECUTION_PLAN.md`: sustituyen indicaciones antiguas de usar una base activa por la reproduccion aislada; el antiguo 7/7 queda identificado como historico.
- `SMOKE_TESTS_READINESS.md`, este informe y `docs/qa/public-smoke-ci-isolation-20261130.json`: reproducción, evidencia y decisión.

## Verificaciones y límites

Las 16 pruebas de seguridad pasan: URL ausente, remota ficticia, nombre local compartido, puerto/run incorrectos, flag ausente, URL alternativa, parámetros de host/socket, marcador/rol/base/versión incorrectos, errores redactados, `.env` ignorado, CLI real de esquema/fixtures y aplicación no local/reutilizada. Los casos de URLs rechazadas comprueban cero consultas a Prisma. Los ejecutables reales rechazan una URL ficticia con una credencial centinela sin imprimirla; no se usó una URL productiva real.

`typecheck`, actionlint 1.7.12 y sintaxis Bash: aprobados. La suite falla con código 1 ante aserciones reales; los informes y los adjuntos se conservan. La publicación mediante `upload-artifact` tiene `if: always()` y debe verificarse en el primer run GitHub tras autorización de publicación; aquí solo se demostró su generación local y se validó el workflow estáticamente.

Evidencia de base: `docs/qa/public-smoke-ci-isolation-20261130.json`. El contenedor tiene `tmpfs` en `/var/lib/postgresql/data`, cero mounts persistentes y publicación únicamente en 127.0.0.1. Los conteos observados son tres usuarios, tres negocios, dos categorías, tres secciones, siete productos/imágenes, seis grupos y una variante; cero órdenes. La identidad y la limpieza se registran por ejecución.

Los artefactos completos se conservan en `playwright-report/` y `test-results/playwright/`, excluidos de Git: HTML y JSON nativos, seis trazas, seis capturas y seis videos de fallo. Se verificaron sus hashes tras las comprobaciones finales. `typecheck` tambien pasa con el manifiesto generado apartado, por lo que los builds habituales no dependen de generar fixtures. El informe de máquina conserva resultados por caso y rutas de adjuntos sin incluir credenciales.

## Resultado completo de Playwright

Comando final: `SMOKE_PORT=3217 bash scripts/run-isolated-smoke.sh --retries=0`. Mismo Node/pnpm/Prisma/PostgreSQL/Chromium y un worker que el job; esta verificacion local final usa cero reintentos para registrar los fallos deterministas. El workflow mantiene dos. La ejecucion anterior con dos reintentos tambien reprodujo los seis fallos originales; los dos escenarios nuevos de carrito requirieron corregir el selector accesible de consentimiento antes de la validacion final.

Resultado: **8 aprobadas, 6 fallidas, 0 omitidas, 0 flaky**, 14 casos en total; codigo de salida **1**. Los 11 casos originales aportan cinco aprobados y seis fallos; los tres casos adicionales pasan. No se cambió ninguna asercion original.

| Archivo | Caso | Resultado |
| --- | --- | --- |
| `business-guide.spec.ts:5` | renderiza la guía, muestra resultados y puede llevar a Productos | FALLIDO |
| `catalog-groups.spec.ts:33` | resuelve deep link válido en un perfil CatalogGroups no-restaurante | APROBADO |
| `catalog-groups.spec.ts:55` | mantiene visibles productos activos sin grupo dentro del catálogo base | APROBADO |
| `catalog-groups.spec.ts:76` | permite pasar de un grupo al catálogo completo y volver sin errores de auth ni reinicios | FALLIDO |
| `catalog-groups.spec.ts:129` | hace fallback a un grupo válido cuando el slug es inválido | APROBADO |
| `isolation-contract.spec.ts:4` | recursos locales, sesión pública y contacto sintético sin envío | APROBADO |
| `isolation-contract.spec.ts:36` | carrito local persistido sin variantes | APROBADO |
| `isolation-contract.spec.ts:36` | carrito local persistido con variante | APROBADO |
| `product-detail.spec.ts:5` | muestra CTAs y permite abrir el flujo básico de carrito | FALLIDO |
| `restaurant-premium.spec.ts:28` | mantiene navegación premium pero usa la experiencia base del catálogo | FALLIDO |
| `restaurant-premium.spec.ts:73` | respeta el deep link válido del grupo inicial | APROBADO |
| `restaurant-premium.spec.ts:92` | puede volver del grupo al catálogo completo y regresar sin errores de auth | FALLIDO |
| `traditional-profile.spec.ts:12` | carga el perfil y abre la pestaña de productos | APROBADO |
| `traditional-profile.spec.ts:25` | conserva la sección activa al volver desde el detalle | FALLIDO |

## Contratos publicos pendientes, separados del aislamiento

| Caso original | Evidencia del primer punto de fallo |
| --- | --- |
| Guia publica | No existe `business-guide-preset-0`; la implementacion actual usa otra entrada comercial. |
| Regreso desde grupo no-restaurante | No existe un boton con nombre accesible exacto `Ver todo`. |
| Detalle de producto | No existe `product-detail-cart-modal`; para un producto simple, la implementacion actual agrega directamente al carrito. El caso original permanece fallido. |
| Entrada al restaurante | En modo restaurante, la implementacion etiqueta el tab como `Menú`, pero la prueba exige `Productos`. El perfil y el deep link de menu si cargan. |
| Regreso desde grupo restaurante | No existe el boton exacto `Ver todo el catálogo`. |
| Seccion tradicional | `catalog-section-chip-camisas` existe con taxonomia correcta, pero esta oculto bajo el filtro colapsado y no se puede pulsar como exige el caso original. |

Son incompatibilidades reproducibles entre implementacion y contrato de prueba. No se concluye que todas sean defectos comerciales: algunas reflejan cambios de UX o selectores. Requieren una revision propia antes de integrar, manteniendo el alcance y las aserciones acordadas. No se ocultaron con skips ni filtros.

Los casos adicionales verifican que el carrito actual guarda y conserva una linea local tras recargar, tanto sin variantes como con la variante sintetica `smoke-variant-restaurant`. Verifican imagen local cargada, `/api/auth/session` exitoso y enlace WhatsApp al numero ficticio sin abrir ninguna conversacion. No se crearon ordenes.

## Limpieza final

El script de reproduccion devolvio codigo 1 y ejecuto su `trap`: cero contenedores de estas pruebas, almacenamiento temporal eliminado y aplicacion de puerto 3217 detenida (conexion rechazada, curl 7). Los 15 worktrees ajenos auditados estaban limpios; no se detuvieron otros servidores.

## Integración

GO para revisar la arquitectura de aislamiento. NO-GO para integrar/activar como suite pública aprobada hasta resolver los contratos de UI pendientes, manteniendo los casos y aserciones existentes, y ejecutar después el workflow real en GitHub. No se ha hecho push, merge ni despliegue.

Base y referencias verificadas: main/origin/main/remoto `8c99f978fff86454f47e6b93c3113e7efb8c6f8e`; `feat/premium-product-form-navigation` permanece en `d6b5bd9dcbab70c8f1f9f0470ca0fddc4e606549`. Worktree `/tmp/myckeo-public-smoke-ci-20261130`; rama `fix/public-smoke-ci-isolation-20261130`. El commit local se informa en la entrega para no introducir una referencia circular dentro de este archivo.
