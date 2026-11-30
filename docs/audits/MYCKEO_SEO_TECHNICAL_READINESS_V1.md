# Myckeo — SEO Technical Readiness V1

Resultado: `MYCKEO_SEO_TECHNICAL_READINESS_V1_READY_FOR_REVIEW`.

## Alcance y reconciliación

Trabajo local del 30 de noviembre de 2026. Base, `main` y `origin/main`: `2c8aa1e93b77dcd29dc5bdfe70120b9369834558`. Rama: `fix/seo-technical-readiness-v1-20261130`. Worktree: `/home/nico/worktrees/myckeo-seo-technical-readiness-v1-20261130`. Se leyó `/home/nico/red-social/AGENTS.md` y se creó este worktree desde main actualizado, conservando los trece worktrees anteriores.

Producción comprobada por Vercel: `dpl_6ZB3gxJfAdkmG9X4cvZb2uiccvMf`, proyecto `red-social` (`prj_iB5Hr9oHgsqEAwnvsTqo5EyUuruy`), equipo `team_iDtsndfHbJjkJqyQspXbeFHR`, Production READY, SHA `2c8aa1e`, aliases `myckeo.com` y `www.myckeo.com`. No se ha publicado esta candidata. La rama independiente `feat/premium-product-form-navigation`, `d6b5bd9`, permanece fuera de la historia candidata.

No se cambiaron componentes comerciales, estilos, feed geográfico, ranking, cursores, paginación, carrito, reservas, autenticación, consultas de las páginas, permisos, esquema Prisma, inventario ni datos remotos. Los cambios de consulta del generador de sitemap se limitan a reflejar la elegibilidad del detalle público ya existente. No se corrigieron nombres ni textos editoriales.

## Diagnóstico confirmado y correcciones

| Hallazgo público antes del cambio | Corrección local | Alcance de la evidencia |
| --- | --- | --- |
| `robots.txt` bloquea JS, CSS e imágenes optimizadas bajo `/_next/`, aunque HTTP responde 200 | Excepciones específicas `/_next/static/` y `/_next/image` | Reglas antes/después, HEAD de recursos y tests de rutas |
| Los 38 enlaces HTML del perfil hacia sus 19 productos incluyen parámetros; `/*?` los bloquea porque el Allow existente es `/productos/` | Allow singular `/producto/`, conservando canonical sin parámetros | No se amplían permisos sobre `/api/` ni rutas privadas |
| Raíces `/admin` y `/myckeoAdmin` no cubiertas por el bloqueo existente | Bloqueo exacto de raíces privadas y prefijo administrativo real | No cambia autorización ni contenido privado |
| Homepage sin canonical propio | Canonical de raíz, resuelto al origen Myckeo | Metadatos HTTP y build real |
| Perfiles y productos inexistentes responden 200 con mensaje de error | `notFound()` para ausencia definitiva; fallos de datos conservan error 500 | Matriz HTTP y prueba nativa del build |
| LocalBusiness aparece en un meta `script:ld+json`, no en un script JSON-LD | Script `application/ld+json` para PUBLISHED | Metadatos y HTML de las páginas reales con datos aislados |
| JSON-LD de producto usa JSON sin escapar el cierre HTML | Serializador compartido que escapa `<` | Payload sintético local se ejecuta antes y no después |
| Sitemap servido es un XML versionado antiguo; el build habitual no lo regenera | Generarlo antes de cada build soportado y retirar la copia versionada | Pruebas del generador, wiring y build aislado |

Las reglas de robots se deciden por la coincidencia más específica; su posición no crea prioridad. Las query strings participan en la coincidencia. Por eso el Allow público existente de `/perfil/` ya gana al bloqueo genérico de parámetros. Se preservan esa conducta, los otros Allow públicos y el sitemap `https://myckeo.com/sitemap.xml`. El matcher de tests cubre los patrones utilizados; no representa una ejecución del robot de Google. Robots regula rastreo y no constituye autorización. [Especificación de Google](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec).

Los perfiles UNLISTED siguen accesibles mediante enlace con `noindex, nofollow`, sin LocalBusiness; HIDDEN sigue sin exponerse. Los resultados definitivos «Negocio no encontrado» y «Producto no encontrado.» pasan a 404. Otros errores no se convierten en ausencias. La comprobación de ausencia del perfil ocurre antes de leer sesión o searchParams: una validación nativa inicial detectó un 500 de fallback estático en la primera candidata local; se corrigió y se verificó nuevamente. Ese diagnóstico no corresponde al deployment público. Un 200 con contenido de error puede ser clasificado como soft 404, pero aquí no se consultó esa clasificación en Google. [Estados HTTP de Google](https://developers.google.com/crawling/docs/troubleshooting/http-status-codes), [notFound de Next.js](https://nextjs.org/docs/app/api-reference/functions/not-found).

Se conservan títulos, descripciones, canonical, Open Graph y Twitter Card de perfiles/productos válidos. Las URLs comerciales compartidas siguen siendo las canónicas sin contexto de retorno; los enlaces internos conservan sus parámetros de navegación. LocalBusiness usa únicamente campos ya públicos y referencias sociales con URL http/https válida; no fabrica Instagram. Product mantiene sus datos y ofertas existentes. El nuevo escape conserva el valor JSON y evita que una descripción cierre el script HTML. No se inyectó ningún payload en producción. Esto habilita datos estructurados interpretables, sin prometer resultados enriquecidos. [JSON-LD de Next.js](https://nextjs.org/docs/app/guides/json-ld), [datos estructurados de Google](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data).

## Homepage: evidencia y propuesta independiente

El HTML público inicial contiene título, descripción, Open Graph, Twitter Card, navegación general y categorías, pero cero enlaces a perfiles y cero a productos; el cuerpo muestra preparación del feed. En Chromium limpio, tras hidratar, se observan 30 anchors de perfiles y 20 de productos en la muestra capturada. El bloqueo de recursos por robots es un obstáculo comprobable para ese renderizado. La falta de enlaces iniciales hace depender ese descubrimiento de JavaScript; no demuestra por sí sola que Google no indexe las páginas. Google puede procesar enlaces tras renderizar, sujeto a sus colas y recursos disponibles. [SEO de JavaScript de Google](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).

No se implementó SSR del feed. Propuesta separada, condicionada a medición posterior: desplegar primero las correcciones aprobadas, inspeccionar recursos y descubrimiento en Search Console y, si persiste el problema, evaluar un bloque visible y acotado de enlaces públicos iniciales o una primera instantánea. Debe usar la política PUBLISHED existente, ser idéntico para usuarios y bots y conservar selección geográfica, ranking y cursores. Antes de aprobarlo: acordar cantidad de enlaces iniciales, presupuesto de TTFB y datos, comprobar hidratación sin duplicados, ausencia de datos privados y equivalencia de navegación. No se autoriza esa implementación con este informe.

## Sitemap efectivo

La captura pública tiene 206 URLs: 55 perfiles, 127 productos, 18 categorías, 3 encuestas y 3 rutas estáticas. Coincide con el archivo versionado de abril de 2026. `next-sitemap.config.js` es configuración heredada sin ejecución en el build efectivo; el generador efectivo es `generate-sitemap.js`.

Una muestra limitada de seis perfiles y seis productos encontró `/perfil/j4-clothes-bogota-u4xs` aún listado, aunque responde 200 con «Perfil no disponible» y noindex. No se determinó si está archivado, eliminado u otra condición, ni se consultaron sus datos privados. No se supone que sea ficticio. Los otros once elementos de la muestra responden 200 indexable. No se afirma haber validado los flags privados de los 206 registros. `/inicio` y `/carrusel` responden 200 y se conservaron.

El generador mantiene `buildPublishedBusinessWhere` y `buildPublishedBusinessRelationWhere`: excluye negocios archivados, suspendidos, eliminados, de prueba, propietarios no elegibles y perfiles no publicados según la política existente. Los productos ahora requieren `disponible`, igual que `getProductBySlug`; no cambia el estado del inventario. Categorías conservan su política global. Se codifican segmentos, escapa XML y deduplica por URL canónica conservando la fecha real más reciente. No se publican campos privados en el XML.

`build`, `build:app` y `build:with-sitemap` generan el XML antes de Next. `public/sitemap.xml` pasa a artefacto ignorado: se elimina únicamente su copia versionada, no la ruta HTTP. Una DB aislada vacía produce las tres rutas estáticas, como corresponde; ese XML de prueba no se incorpora al commit. El build debe fallar si no puede leer los datos, en vez de publicar silenciosamente una lista antigua. El proceso necesita acceso de lectura a la DB configurada durante el futuro build, dependencia que deberá comprobarse en la integración; aquí no se copiaron secretos.

La lista se actualiza en cada build, no continuamente. Cambios de visibilidad entre deployments pueden dejar entradas obsoletas hasta el siguiente build; las rutas siguen aplicando su política de acceso. Queda para una tarea separada elegir periodicidad de regeneración. Se añaden límites explícitos de 50.000 URLs y 50 MB: al superarlos se detiene el build y se exige particionar, sin truncar registros. La partición y un sitemap index no se implementan con el volumen actual. [Guía de sitemap de Google](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).

## Validación ejecutada y límites

| Comprobación nueva | Resultado |
| --- | --- |
| Jest focalizado: robots, sitemap, metadatos, JSON-LD, visibilidad, presentación y regresión del feed | 192 PASS, 13 suites; 0 FAIL y 0 skipped |
| Lint | PASS; advertencia heredada `_body` en ActivationBootstrap.test.tsx |
| Typecheck | PASS |
| Build de Next 15.5.9 con Node 22.23.5 | PASS |
| HTTP de páginas reales en runtimes con datos congelados, tres agentes | 66 casos: 33 base y 33 candidata; estados/metadatos esperados |
| HTTP nativo con `next start` sobre el build real y DB aislada vacía | 15 casos, tres agentes: raíz/robots/sitemap 200; perfiles/productos inexistentes 404 |
| Negativos de visibilidad | 9 casos 404/noindex; sin texto privado de fixture HIDDEN |
| Chromium, homepage/perfil a 390 y 1440 px | Cuatro pares con geometría, textos y enlaces iguales; sin desbordamiento |
| `git diff --check` | PASS |

No se presenta toda la suite del repositorio como ejecutada. El build usa PostgreSQL 15.20 desechable en loopback y cliente Prisma previamente generado con el mismo esquema; se ejecutaron generador de sitemap y `next build`, sin regenerar el cliente. No hubo seeds ni conexiones mutables remotas. Se aplicó el esquema únicamente a esa DB local vacía y se bloqueó la salida HTTP de los procesos de aplicación. `MYCKEO_NO_INDEX=true` añade deliberadamente X-Robots-Tag al build aislado; no es configuración publicada ni defecto de producción. La matriz con fixtures conserva la política real de metadatos de páginas válidas. Googlebot y Facebook son agentes simulados, no visitas verificadas de sus servicios.

Para la comparación visual se congelaron las mismas respuestas de datos en copias temporales de base/candidata; las páginas de perfil/producto y componentes comerciales reales se conservaron. El feed congelado sirve solo a comparación visual, no a demostrar SSR. Los seams están enumerados en `runtime-boundaries.json`. No hay igualdad de píxeles en todos los pares: perfil móvil coincide, mientras hay variaciones residuales en las otras capturas y diferencias de imágenes en el feed de escritorio. No se atribuyen a una regresión de código visual: sus fuentes y CSS no cambiaron y las mediciones de estructura coinciden; la comparación de assets no es concluyente. No se certifican pruebas físicas iOS/Android ni login real del propietario.

La evidencia compacta reproducible está en [seo-technical-readiness-v1-evidence](./seo-technical-readiness-v1-evidence/verification-summary.json), con logs, matrices HTTP, prueba de escape y ocho capturas. Ejecuciones y capturas públicas adicionales se conservan fuera de Git en `/home/nico/worktrees/MYCKEO_SEO_TECHNICAL_READINESS_V1_20261130`, incluidos los scripts de ejecución sin archivos de entorno ni bases. `production-fallback-before.json` documenta exclusivamente el primer fallback local fallido, corregido antes de los quince casos finales.

| Pantalla | Antes | Después |
| --- | --- | --- |
| Home 390 | [Captura](./seo-technical-readiness-v1-evidence/baseline-home-390.png) | [Captura](./seo-technical-readiness-v1-evidence/candidate-home-390.png) |
| Home 1440 | [Captura](./seo-technical-readiness-v1-evidence/baseline-home-1440.png) | [Captura](./seo-technical-readiness-v1-evidence/candidate-home-1440.png) |
| Perfil 390 | [Captura](./seo-technical-readiness-v1-evidence/baseline-profile-390.png) | [Captura](./seo-technical-readiness-v1-evidence/candidate-profile-390.png) |
| Perfil 1440 | [Captura](./seo-technical-readiness-v1-evidence/baseline-profile-1440.png) | [Captura](./seo-technical-readiness-v1-evidence/candidate-profile-1440.png) |

## Archivos de aplicación y tests

- `public/robots.txt`: excepciones de render y producto; cierres de raíces privadas.
- `generate-sitemap.js`, `package.json`, `.gitignore`, eliminación versionada de `public/sitemap.xml`: generación efectiva y segura por build.
- `src/app/(catalogo)/page.tsx`: canonical propio, sin modificar renderizado del feed.
- `src/app/(catalogo)/perfil/[slug]/page.tsx`: 404/error y script LocalBusiness.
- `src/app/(catalogo)/producto/[slug]/page.tsx`: 404/error y escape del script Product.
- `src/lib/seo/structured-data.ts`: serialización segura y datos públicos LocalBusiness.
- `generate-sitemap.test.ts`, `src/app/(catalogo)/perfil/[slug]/page.test.ts`, `src/lib/seo/{robots,structured-data,product-metadata}.test.ts`: reglas, visibilidad, metadatos y negativos.
- `e2e/business-profile-premium/prepare-runtime.cjs`: extractor de wrapper compatible con el script invisible anterior a Suspense; solo herramienta de prueba.
- Este informe y evidencia: documentación de alcance, resultados y limitaciones.

## Search Console: comprobaciones pendientes

No existe conexión autorizada disponible. No se consultó el índice real, canonical elegido por Google, último rastreo, WRS, recursos bloqueados ni sitemap enviado. Pasos para una persona con acceso a la propiedad, después de un despliegue independiente aprobado:

1. Abrir la propiedad de Myckeo. Inspeccionar raíz, perfil de referencia y un producto canónico. Registrar estado indexado, fecha de rastreo, canonical declarado y elegido, y motivo de exclusión si existe.
2. Ejecutar «Probar URL publicada». Guardar HTML, captura y lista de recursos de «Ver página probada»; comprobar enlaces y carga de `/_next/static/` e imágenes. Comparar con la versión indexada. La prueba live no confirma que una página vaya a indexarse ni qué canonical elegirá Google.
3. En Sitemaps, verificar o enviar `https://myckeo.com/sitemap.xml`, lectura correcta, fecha y URLs descubiertas. Registrar rechazos y comparar ejemplos con la política vigente.
4. Revisar el informe de robots.txt y las estadísticas de rastreo: última lectura, errores de host, respuestas 4xx/5xx y recursos. Si Google conserva reglas antiguas, usar la opción disponible de solicitar actualización y volver a inspeccionar.
5. Tras un intervalo de rastreo medido, comparar descubrimiento e indexación con la línea base antes de decidir SSR. La validación live y el cambio de User-Agent local no sustituyen los informes del índice. [Inspección de URL en Search Console](https://support.google.com/webmasters/answer/9012289).

## Decisión

**GO para revisión e integración local de esta candidata acotada.** No implica aprobación ni ejecución de publicación. La indexación efectiva continúa pendiente de Search Console y de la futura configuración de build en Vercel. Deben mantenerse como asuntos independientes el SSR mínimo condicionado a medición, la actualización del sitemap entre builds, la política existente de productos de negocios UNLISTED y los pendientes editoriales previamente documentados. No se alteró ninguna de esas decisiones.

Sin merge, push ni deployment. El SHA final se entrega junto al informe y en el registro externo de cierre para evitar insertar la identidad de un commit dentro de sí mismo.
