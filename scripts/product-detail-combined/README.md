# Product Detail Premium V1 combinado

Solo candidata local. Base main publicada: `499c0d15c2e05c407075f38d78e4b88b766edef3`, árbol `ec74db4fd4d22ff4720252bfdc239419e890fec3`. Se incorpora mediante merge la candidata original `2e0148872c8aafd3c5cb3559d917ffd17bf51f9e`, conservando su rama, evidencia y preview.

Desde `/home/nico/worktrees/myckeo-product-detail-premium-v1-combined`, con la base propia existente:

```bash
node scripts/product-detail-combined/environment.mjs start
```

Abrir `http://127.0.0.1:3236/producto/zenshorts-review-local`. Referencia main local: `http://127.0.0.1:3235/producto/zenshorts-review-local`. La original sigue en `http://127.0.0.1:3232/producto/zenshorts-review-local`.

Preparación desde una base nueva, sin leer .env:

```bash
pnpm install --frozen-lockfile --offline --ignore-scripts
pnpm prisma:generate
node scripts/product-detail-combined/database.mjs create
node scripts/product-detail-combined/environment.mjs prepare
node scripts/product-detail/cache-media.mjs
node scripts/product-detail-combined/environment.mjs seed
node scripts/product-detail-combined/environment.mjs build
node scripts/product-detail-combined/environment.mjs start
```

`--offline` presupone el cache pnpm local; puede omitirse en otra máquina sin cambiar el lockfile. Las tres fotos ya están cacheadas en esta entrega. `cache-media.mjs` solo hace GET de las imágenes públicas registradas y escribe la carpeta runtime de medios de este worktree; no utiliza el runner/DB de la candidata original. No ejecutar create/prepare/seed sobre una preview existente. El seed rechaza un esquema con usuarios. `--supplement` solo añade las fixtures identificadas dentro de esta base marcada.

PostgreSQL 16 propio: `myckeo-product-detail-combined-20261201`, puerto `127.0.0.1:5545`, base `myckeo_product_combined`, tmpfs. El runner verifica nombre y comentario de propiedad antes de ejecutar comandos. Variables mediante lista permitida, credenciales ficticias, integraciones ausentes y sin transporte de notificaciones. No cambia schema.prisma ni migraciones. El bootstrap solo prepara la base desechable.

Fixtures: simple, multi, single, sold, all-sold, food, broken, empty, price-long, reviews-order y reviews-unrated. Las últimas tres se abren en `/producto/product-review-<nombre>`. La última contiene una reseña existente sin calificación. Reviews-order contiene una antigua de 5, una reciente de 1 y una sin calificación. Fotos/texto del producto de referencia son el snapshot público previo; los demás datos son sintéticos.

```bash
node scripts/product-detail-combined/verify.cjs
node scripts/product-detail-combined/verify-corrections.cjs
node scripts/product-detail-combined/verify-recommendations.cjs
node scripts/product-detail-combined/capture.cjs
```

Los scripts crean contextos nuevos de Chromium, bloquean otros orígenes y no envían pedidos, reservas, reseñas o follows. El diálogo autenticado usa exclusivamente una sesión del usuario sintético; no se envía el formulario. Las capturas comparan builds de main y combinado sobre los mismos datos. Baseline exportado en `/tmp/myckeo-product-combined-main`, con dependencias/build propios; reiniciar allí con:

```bash
node scripts/product-detail-combined/environment.mjs command pnpm exec next start --hostname 127.0.0.1 --port 3235
```

Las evidencias se escriben en `/tmp/myckeo-product-combined-evidence`. Los viewports son CSS, DPR 1, altura 1000 salvo los casos 390×844 y 320×568. Swipe emulado en Chromium; sin certificación sobre dispositivos físicos o teclado de sistema operativo.

El Public smoke conserva runner y specs vigentes de main. Ejecutarlo en la copia `/tmp/myckeo-product-combined-smoke` evita sobrescribir el build/manifiestos de revisión:

```bash
SMOKE_PORT=3237 bash scripts/run-isolated-smoke.sh --retries=0
SMOKE_HOST=127.0.0.1 SMOKE_PORT=3237 node scripts/check-smoke-app-stopped.mjs
```

Ctrl+C en la terminal propia detiene la preview. Los PID exactos figuran en el informe/manifest de entrega; confirmar su puerto antes de enviar TERM. Solo después de detener las dos previews combinada/main, si se quieren descartar datos: `node scripts/product-detail-combined/database.mjs stop`. Valida la etiqueta y detiene solo su contenedor. No usar los comandos database/start de `scripts/product-detail/`: corresponden a la original, que permanece conservada.
