# Revisión aislada del perfil público

Estos archivos son herramientas de prueba. No se importan desde la aplicación y no añaden rutas al build de producción.

Referencia: `e0409fecf08dc1eda80190df3c1839d0d8233559`. Las fixtures de restaurante, grupos, reseñas y servicios son lecturas públicas congeladas del 26/11/2026. `publications-continuation.json` conserva las ocho publicaciones posteriores a las veinte iniciales. Los escenarios de tienda, profesional, datos escasos y sesión propietaria son sintéticos y están identificados como tales. La simulación de catálogo general cambia solo el modo de presentación de la muestra en el runtime temporal.

## Abrir localmente

Desde la raíz del worktree, con dependencias instaladas y Prisma Client generado, en dos terminales:

```bash
node e2e/business-profile-premium/prepare-runtime.cjs --reference
```

```bash
node e2e/business-profile-premium/prepare-runtime.cjs
```

Espera a que cada servidor muestre `Ready`. Referencia en `http://127.0.0.1:3470/perfil/parrilla-internacional-tunja-tunja-r3jq` y candidata en `http://127.0.0.1:3471/perfil/parrilla-internacional-tunja-tunja-r3jq`.

El launcher exporta la referencia Git a una copia temporal y copia los componentes de la candidata para su variante. Lee datos de memoria, sustituye únicamente las fronteras declaradas de SSR/grupos/productos/servicios y utiliza secretos nuevos de vida local; no carga `.env` del proyecto original. La base configurada en el runtime apunta a un puerto local cerrado. El proceso bloquea HTTP saliente mediante el guard existente. Solo escucha loopback y conserva el puerto 3400. No exponer estas copias en Internet.

Las sesiones de propietario se simulan únicamente en el navegador de pruebas: abrir el servidor manualmente no crea una sesión ni permite entrar en una cuenta real. Los enlaces comerciales conservan sus destinos de producto; en pruebas automatizadas se bloquean los contactos externos y las escrituras. No enviar mensajes ni formularios durante una revisión manual.

## Pruebas y capturas

```bash
pnpm exec playwright test --config e2e/business-profile-premium/playwright.config.cjs
node e2e/business-profile-premium/capture.cjs --reference
node e2e/business-profile-premium/capture.cjs
```

`PROFILE_REVIEW_DIR` permite situar runtimes, registros, caché de fotografías y capturas fuera del worktree. Por defecto se utiliza `test-results/business-profile-premium`. `PROFILE_TEST_BROWSER` selecciona un Chromium instalado si su ruta difiere. `PROFILE_RESULT_FILE` separa los resultados de ejecuciones focales.

El comparador usa las mismas fotografías públicas y relaciones en ambas versiones. El guard del navegador permite lecturas del catálogo local, simula únicamente sesión/seguimiento y fronteras declaradas, y rechaza acciones mutables. Ninguna fixture ni ruta temporal se copia a `src` del worktree funcional. Los recursos Cloudinary se cachean para reproducibilidad; esto no es un benchmark de red/CDN ni una prueba de Safari iOS o Chrome Android físicos.

La validación del build se realiza aparte en el worktree funcional con PostgreSQL local desechable, claves temporales y HTTP externo bloqueado; nunca con `.env` de producción. No se ejecuta `smoke:fixtures` ni se repite la matriz SQL histórica.

Los teléfonos y direcciones de los escenarios sintéticos son datos de ejemplo, no destinos para contactar. `PROFILE_REVIEW_PORT` permite validar una copia en otro puerto local.
