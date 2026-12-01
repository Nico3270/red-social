# Public smoke: CI aislada

La suite utiliza exclusivamente PostgreSQL 16 temporal, con credenciales sintéticas y una base por ejecución. No configurar secretos `DATABASE_URL` ni `SMOKE_DATABASE_URL` para este workflow. La recuperación local posterior aprobó tres suites de 14 casos sin retries, fallos, omitidas ni flaky; ver el informe de recuperación. GitHub Actions aún requiere una ejecución real después de publicar la rama con autorización.

## Arquitectura y protección

`.github/workflows/smoke-tests.yml` atiende `pull_request`, `push` a `main` y `workflow_dispatch`, en un runner hospedado `ubuntu-24.04`. Usa Node 20.20.0, pnpm 10.19.0 y las versiones del lockfile: Prisma/client 6.18.0, Next.js 15.5.9 y Playwright 1.59.1.

1. GitHub crea un servicio `postgres:16`, con almacenamiento `tmpfs` y puerto publicado únicamente en `127.0.0.1`.
2. La base se llama `myckeo_smoke_<run_id>_<run_attempt>`. El usuario y la contraseña son sintéticos y exclusivos de pruebas.
3. Antes de instalar dependencias se verifica la configuración de la URL, la imagen del servicio, la identidad SQL y PostgreSQL 16. Se marca **únicamente** esa base recién creada mediante un comentario de base de datos ligado a la ejecución.
4. Se instalan dependencias con `--frozen-lockfile` y se genera explícitamente el cliente Prisma.
5. Las pruebas de seguridad comprueban los rechazos y la supresión de conexiones/credenciales en mensajes de error.
6. Antes de preparar el esquema, el programa verifica vía Prisma `current_database`, `current_user`, versión 16 y comentario de identidad. Exige que `public` no contenga tablas. Aplica `prisma db push --skip-generate`, sin reset ni aceptación de pérdida de datos.
7. El bootstrap vuelve a verificar la identidad. En una base vacía crea las fixtures en una transacción; posteriores invocaciones verifican el marcador y una huella de todas las tablas, sin escrituras ni duplicados. Rechaza datos alterados o ajenos a la carga registrada.
8. Se ejecuta `typecheck` y `smoke:build`: verifica identidad y compila con `next build`, sin scripts de sitemap/despliegue. Se instala Chromium y Playwright inicia `next start`, con proceso propio. La compilación y el runner reciben solo variables permitidas y credenciales sintéticas; se descartan claves de integraciones de la terminal. Ocho rutas HTTP locales comprueban disponibilidad antes de los cronómetros de las pruebas. No se reutilizan servidores; se rechaza `SMOKE_BASE_URL` incluso fuera de CI.
9. Las pruebas bloquean solicitudes del navegador fuera del origen local. WhatsApp se valida por su enlace, sin abrirlo ni enviar mensajes. Los carritos son locales.
10. Un fallo real conserva el código de salida distinto de cero. El wrapper exige exactamente 14 casos realmente aprobados: rechaza informes vacíos/incompletos, omitidos, flaky y anotaciones de fallo esperado, aunque los contadores agregados parezcan verdes. No hay `continue-on-error`.
11. `if: always()` publica HTML, JSON, capturas, vídeos, trazas, manifiesto sintético, constancia de bootstrap y disponibilidad inicial. Cada caso adjunta captura y diagnóstico de URL, sesión anónima, consola y respuestas 5xx. Después, el mecanismo nativo del runner hospedado elimina el servicio y su `tmpfs` al terminar el job, también en fallo o cancelación; no hay volúmenes persistentes.

El job tiene `contents: read`, checkout sin credenciales persistidas, ningún secreto de aplicación y ningún `pull_request_target`. Un PR de fork ejecuta código únicamente en el runner y servicio desechables. La protección evita conexiones accidentales: no pretende impedir que código arbitrario de un PR modifique su propia base temporal.

Los programas smoke no cargan archivos `.env`. La URL debe ser explícita y coincidir exactamente con loopback, puerto, usuario, contraseña, base y query `?schema=public`; se rechazan parámetros de red adicionales. No hay fallback desde ni hacia `SMOKE_DATABASE_URL`. El servidor Next se ejecuta desde un checkout limpio sin archivos de entorno locales.

## Compatibilidad real del esquema

El datasource usa el conector PostgreSQL estándar de Prisma. Las rutas públicas verificadas usan `PrismaClient`; no requieren una conexión Neon real ni extensiones Neon.

**El historial de migraciones no se puede reproducir completo sobre una base vacía.** Se ejecutó `prisma migrate deploy` exclusivamente en el primer contenedor temporal. Encontró 54 migraciones y abortó con `P3018` / PostgreSQL `P0001` en `20260815163831_normalize_legacy_business_profile_completion`: exige exactamente cuatro usuarios comerciales, pero encontró cero. Esa migración contiene nombres de negocios y una normalización de datos histórica. No se insertaron réplicas de esos negocios, no se alteraron migraciones ni se modificó `schema.prisma`.

El contenedor de ese diagnóstico se eliminó. Para smoke se aplica el **esquema actual** sobre una base nueva, vacía y verificada, usando `db push`. Esta suite verifica la aplicación sobre ese esquema, **no certifica el replay de migraciones ni un despliegue de base de datos**. No se debe trasladar este procedimiento a una base real o compartida.

## Fixtures mínimas

`e2e/smoke/seed-isolated.ts` crea, de forma transaccional:

| Recurso | Contenido |
| --- | --- |
| Usuarios y negocios | Tres propietarios y tres negocios sintéticos: tradicional, restaurante y CatalogGroups no-restaurante |
| Taxonomía | Dos categorías y tres secciones del registro estático `src/seed/seed.ts`; solo se importan esos valores, no se ejecutan los seeds de la aplicación |
| Tradicional | Producto disponible, relación con sección reconocida y contacto sintético |
| Restaurante | Raíz y dos subgrupos, productos asociados, producto sin grupo, una variante activa con stock y opción Tamaño |
| No-restaurante | Raíz y dos subgrupos, productos asociados y producto activo sin grupo |
| Totales | 7 productos, 7 imágenes locales, 6 CatalogGroups, 4 asociaciones grupo/producto, 1 variante y 1 opción |
| Contacto | `12025550123`, número ficticio del bloque NANP 555-01xx; emails `example.invalid`, contraseña de login deshabilitada |

El marcador de entorno es la **identidad de la base**. Los negocios tienen `isTestData=false` y usuarios completos porque la política pública oculta filas marcadas; esto solo ocurre dentro de PostgreSQL temporal verificado. No cambia la política de visibilidad de Myckeo.

Los IDs de sección deben coincidir con `initialData.secciones`: el filtro y el resolvedor de deep links consultan ese registro estático. IDs arbitrarios producen fixtures incompletas aunque las relaciones SQL existan. Los nombres de negocio no son subcadenas de nombres de producto, para evitar ambigüedades de los localizadores existentes.

El generador usa las consultas públicas reales para construir el manifiesto e identifica su `runId` y `attempt`. El lector rechaza manifiestos incompletos o de otra ejecución. `.generated/fixtures.json` se genera en cada ejecución y se excluye de Git. No se reutilizan negocios reales, imágenes remotas ni contactos comerciales.

## Reproducción local segura

Usar un worktree nuevo sin `.env*`, Docker y Node 20.20.0. Con pnpm 10.19.0 disponible:

```bash
SMOKE_PORT=3217 bash scripts/run-isolated-smoke.sh --retries=0
```

El script crea una base nueva con puerto de PostgreSQL dinámico en loopback, instala dependencias, genera cliente/esquema/fixtures, comprueba reutilización idempotente, ejecuta las pruebas de seguridad/regresión, `typecheck`, compilación y Playwright; verifica después que no cambien las filas, y elimina su contenedor mediante `trap` incluso si una prueba falla. No cambia ni detiene otros contenedores o servidores. Si falta alguna biblioteca del sistema para Chromium, instalar las dependencias de Playwright en el entorno de pruebas; GitHub usa `playwright install --with-deps chromium`.

Para comprobaciones focalizadas sobre otra base nueva:

```bash
SMOKE_PORT=3217 SMOKE_EXPECTED_TESTS=3 bash scripts/run-isolated-smoke.sh e2e/smoke/isolation-contract.spec.ts --retries=0
```

`pnpm smoke:ci` exige que ya exista una base temporal marcada y vacía: prepara esquema, fixtures, compilación y suite. Para una selección distinta de los 14 casos, indicar explícitamente `SMOKE_EXPECTED_TESTS` (1 en una ejecución individual). Para uso local completo se recomienda el script anterior, que también gestiona el ciclo de vida del contenedor.

No apuntar estos programas a una aplicación o base compartidas. No resolver errores proporcionando secretos reales. Las conexiones no autorizadas deben seguir fallando.

## Evidencia y decisión

La última ejecución de GitHub inspeccionada es [46565188951](https://github.com/Nico3270/red-social/actions/runs/46565188951), sobre `8c99f978fff86454f47e6b93c3113e7efb8c6f8e`: falló en `Validate smoke environment`, con `DATABASE_URL` vacío; instalación, fixtures y Playwright fueron omitidos. Los cinco runs más recientes consultados también estaban en fallo.

El estado histórico de aislamiento está en [PUBLIC_SMOKE_CI_ISOLATION_REVIEW.md](docs/PUBLIC_SMOKE_CI_ISOLATION_REVIEW.md). La recuperación de los seis escenarios, contratos actuales, validaciones sin retries y decisión vigente se registran en [PUBLIC_SMOKE_SIX_FAILURE_RECOVERY.md](docs/PUBLIC_SMOKE_SIX_FAILURE_RECOVERY.md).

No se ha publicado esta rama ni se ha ejecutado este workflow corregido en GitHub. Ningún resultado local equivale a afirmar GitHub Actions verde.

Referencias técnicas: [servicios y puertos en GitHub Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax), [ciclo de vida de servicios](https://docs.github.com/en/actions/tutorials/use-containerized-services/use-docker-service-containers), [Prisma 6: esquema mediante db push](https://docs.prisma.io/docs/orm/v6/prisma-migrate/workflows/prototyping-your-schema).

## Contratos de la versión aprobada

Las 14 pruebas mantienen su propósito y nombres. La guía abre el catálogo directamente y ofrece presets en un panel secundario; los restaurantes presentan la pestaña Menú; «Todo» elimina la selección de grupo conservando el catálogo completo. Elegir un grupo prioriza sus productos y conserva productos sin grupo. Se comprueban URL, selección visible y `aria-pressed`, recarga e historial, así como enlaces al detalle y retorno al contexto.

Un producto simple se agrega directamente al carrito. Una única variante activa en una tarjeta queda seleccionada; el detalle con variantes conserva su modal. Se validan cantidad, precio, variante y persistencia local. El filtro tradicional «Tipo de producto» se abre antes de seleccionar Camisas. WhatsApp se inspecciona mediante el enlace sintético, sin envío. No se simulan esas funcionalidades ni se omiten pruebas para obtener un PASS.
