# Revisión local de ficha de producto

Código candidato separado de main y de Social UI. Base exacta `00922e3b1ef197ebe314dc49a39a0fa7e6420de8`. No requiere variables ni credenciales comerciales. Ejecutar desde este worktree.

```bash
pnpm install --frozen-lockfile --offline --ignore-scripts
pnpm prisma:generate
node scripts/product-detail/database.mjs create
node scripts/product-detail/environment.mjs prepare
node scripts/product-detail/cache-media.mjs
node scripts/product-detail/environment.mjs seed
node scripts/product-detail/environment.mjs build
node scripts/product-detail/environment.mjs start
```

`--offline` presupone el cache de pnpm de esta máquina; puede omitirse en una máquina nueva manteniendo el lockfile. `cache-media` hace únicamente GET de las tres imágenes públicas registradas. En esta entrega ya están cacheadas. No volver a ejecutar create/prepare/seed sobre una preview existente. El seed rechaza un esquema con usuarios; `--supplement` solo crea las fixtures adicionales identificadas mediante upsert en la misma base marcada.

Preview: `http://127.0.0.1:3232/producto/zenshorts-review-local`. Casos: `/producto/product-review-multi`, `-single`, `-sold`, `-all-sold`, `-broken`, `-empty`, `-food`. Perfil de ensayo: `/perfil/product-review-local?tab=productos&group=shorts`; sección real: `camisas`.

PostgreSQL 16 propio: contenedor `myckeo-product-detail-review-20261201`, puerto `127.0.0.1:5544`, almacenamiento tmpfs. Todos los comandos del runner validan nombre y comentario de identidad antes de entrar a Prisma. Variables de proceso por lista permitida; sin leer `.env`. Sin migraciones ni copia de secretos. El seed marca `isTestData:false` solo dentro de esta base desechable para ejercitar el filtro público real; no modifica su política.

Los scripts de navegador crean contextos nuevos y solo permiten solicitudes a su origen local. WhatsApp y compartir se verifican como destinos; no se abren. Seguir solo abre la puerta anónima de autenticación. Carrito y favoritos se limitan al almacenamiento local de cada contexto.

```bash
node scripts/product-detail/verify.cjs
node scripts/product-detail/capture.cjs
```

Capturas: 320, 390, 768, 769, 1440 y 1920 CSS px × 1000; DPR 1, escala 1. `capture.cjs` necesita también la base exacta con next start en `3233`, mismos datos y mismas imágenes. No son pruebas sobre dispositivos físicos. Las evidencias se escriben en `/tmp/myckeo-product-evidence`.

Public smoke usa el runner sin cambios de la base. Ejecutarlo en una copia de las fuentes de la candidata evita sobrescribir `.next`, manifiestos o fixtures de la preview:

```bash
SMOKE_PORT=3234 bash scripts/run-isolated-smoke.sh --retries=0
SMOKE_HOST=127.0.0.1 SMOKE_PORT=3234 node scripts/check-smoke-app-stopped.mjs
```

Detener la preview con Ctrl+C en su terminal. Para eliminar únicamente su base, después de detener la app: `node scripts/product-detail/database.mjs stop`. Ese comando comprueba la etiqueta de propiedad antes de detener el contenedor. Elimina sus datos tmpfs; para conservar la revisión actual, dejar el contenedor encendido. No afecta a los contenedores ni puertos de Social UI.


Social UI ya está publicado en main `499c0d15c2e05c407075f38d78e4b88b766edef3` (árbol `ec74db4fd4d22ff4720252bfdc239419e890fec3`). Esta candidata conserva su base original; no está combinada ni certificada contra ese main. Véase el informe de reconciliación en `docs/reviews/product-detail-premium-v1-20261201.md`.

Verificación adicional de las recomendaciones: `node scripts/product-detail/environment.mjs command node scripts/product-detail/verify-recommendations.cjs`. Usa contextos nuevos en 390 y 1440, sin datos reales.
