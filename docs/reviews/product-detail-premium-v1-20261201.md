# Product Detail Premium V1 — candidata local

Estado: **MYCKEO_PRODUCT_DETAIL_PREMIUM_V1_READY_FOR_REVIEW**. Propuesta funcional para revisión visual. No se integró en main, no hubo push ni despliegue. La combinación futura debe prepararse en otro worktree, conservando esta candidata.

## Base, rama y árbol evaluado

- Rama: `prototype/product-detail-premium-v1-20261201`.
- Worktree: `/home/nico/worktrees/myckeo-product-detail-premium-v1-20261201`.
- Base exacta conservada: **`00922e3b1ef197ebe314dc49a39a0fa7e6420de8`**. Al comenzar coincidía con main remoto, comprobado con `git ls-remote origin refs/heads/main`; era la última publicación informada. También se observó por GET anónimo la ficha pública de referencia.
- Nuevo main informado durante el trabajo y confirmado por lectura: **`499c0d15c2e05c407075f38d78e4b88b766edef3`**, árbol **`ec74db4fd4d22ff4720252bfdc239419e890fec3`**. No se hizo rebase, merge, cherry-pick ni cambio de base.
- Galería: `5ee988a8354f0aa386810937b7be005bc911fcbf`. Presentación, acciones y contexto: `45e923682321916103d82c013ae719b56904b2f1`. El commit final de pruebas/documentación y el árbol definitivo están registrados, sin autorreferencia, en `delivery.json` del paquete. `git log` conserva los tres grupos revisables.
- `AddFavorites`, `ProductCard`, `useQuickAddSelection`, stores de carrito/favoritos, helpers de URLs, cabecera/layout y todos los specs/runner de Public smoke permanecen sin cambios respecto a esta base. La rama del formulario premium permanece fuera del alcance.

## Diagnóstico y decisiones

La ficha anterior situaba el texto completo antes de WhatsApp/carrito, centraba párrafos largos, no presentaba al vendedor junto a la compra y utilizaba una galería automática con recorte. Especificaciones dominaba la compra y su modal carecía del manejo de foco/Escape esperado. El favorito del detalle no recibía nombre accesible. Las recomendaciones eran del mismo negocio y categoría, no una similitud semántica garantizada.

La candidata alinea galería e información por arriba en escritorio, limita el contenedor a 1320 px y reúne precio, WhatsApp y Agregar/Elegir antes de la descripción. Usa las tipografías locales y colores/bordes del perfil premium de la base: acento Myckeo, superficies claras, texto ciruela/gris y WhatsApp verde. El vendedor aparece con avatar, nombre enlazado, ubicación pública y el FollowButton existente; el negocio propio se reconoce mediante la sesión existente. El DTO solo añade ciudad/departamento a la lectura pública ya realizada; sin esquema ni consulta de usuario adicional.

El producto simple conserva agregado directo de una unidad y combinación/persistencia del store. Las variantes, cantidad, stock, preselección única y validadores siguen a cargo de `useQuickAddSelection` y del modal existente. WhatsApp usa el precio efectivo al elegir una variante y el texto contextual original. Un slot opcional del modal permite consultar esa selección sin perderla. Su panel ahora tiene scroll en alturas pequeñas y las opciones exponen estado seleccionado. No se añadió una franja fija de compra: las acciones ya están juntas y una segunda franja competiría con la navegación inferior.

Se usa `descripcionCorta` cuando existe; si falta, un extracto del texto recibido. El texto completo sigue accesible mediante un details/summary nativo. Especificaciones también usa ese patrón, sin modal, sin bloqueo de scroll ni foco detrás. No se transformaron afirmaciones promocionales en características nuevas. Compartir sigue el patrón del perfil: API nativa, copia, alternativa manual seleccionable y cancelación silenciosa. El consumidor proporciona nombre al favorito y activa su estado accesible sin editar el componente compartido.

La galería usa la variante explícita `product-detail`; su segundo consumidor legacy conserva el carrusel original. Respeta las proporciones mediante contain, orden y archivos reales, fondo neutro, controles manuales, miniaturas en escritorio y swipe/posición en móvil. La ampliación usa Headless UI ya instalado: cierre visible, Escape, foco inicial/contenido/restaurado, navegación por botones/flechas y sin animación. Una imagen, ausencia e imagen fallida se verificaron con los fallbacks existentes. Las dimensiones declaradas responden al espacio real.

Las reseñas del producto se cargan con Suspense, sin la segunda petición inicial duplicada. Ausencia y fallo son distintos, hay reintento, y se conserva la invitación según sesión y el formulario existente. Su diálogo usa el patrón accesible instalado. La vista previa social reutiliza `getPublicacionesNegocio` con máximo tres resultados públicos y sin personalización; muestra una publicación que no sea testimonio. Es secundaria y no atribuye ausencia universal cuando la muestra no contiene una publicación útil. El acceso al perfil siempre permanece. Las recomendaciones mantienen la consulta original: mismo negocio + categoría, cuatro como máximo, prioridad/fecha descendentes; el título es “Más de [negocio]”, con distribución local según espacio/cantidad.

## Comparación visual y datos

Comparador: [abrir index.html](../../artifacts/product-detail-premium-v1-20261201/index.html). [ZIP portable](../../artifacts/product-detail-premium-v1-20261201/myckeo-product-detail-premium-v1-20261201.zip). Extraer y abrir index.html sin servidor ni conexión. `candidate.patch`, informes, JSON, logs y capturas van incluidos. El ZIP no contiene env, tokens, bases, dependencias ni builds.

Ambos builds usan la misma base PostgreSQL desechable y las mismas tres fotos cacheadas/texto público de ZenShorts, en el mismo orden. Slug local distinto, vendedor/ubicación/contacto/stock/variantes/reseñas/publicación de ensayo sintéticos y declarados. No se usó DB comercial ni se enviaron mensajes, pedidos, reservas, reseñas o follows reales. La sesión de prueba del diálogo se firmó solo para el usuario sintético y su secreto local conocido; no se guarda el token en el paquete. Las lecturas públicas remotas se limitaron al HTML y las fotos de referencia.

Capturas nuevas: **320, 390, 768, 769, 1440 y 1920 CSS px × 1000**, DPR 1 y escala 1; inicio y scroll Y=600 en ambas versiones. Son viewports de Chromium; el swipe se emula mediante su canal de entrada táctil. No son dispositivos físicos ni observaciones deducidas del zoom. Se incluyen 24 capturas comparables y estados adicionales de galería ampliada, opciones y contexto social. `measurements.json` contiene rectángulos del DOM y anchura real, no mediciones inferidas de imágenes.

| Medida | Base | Candidata |
| --- | ---: | ---: |
| Botón de carrito, Y inicial en 390 | 1489 | 763,77 |
| Botón de carrito, Y inicial en 1440 | 804 | 497,77 |
| Compra en 390 | Después del texto completo | Precio/WhatsApp/Agregar juntos; botón termina en Y=809,77, navegación comienza en 936 |
| Galería / título en 1440 | Columnas centradas en altura | Ambos comienzan en Y=335 |
| Imagen | cover | contain |
| Desbordamiento horizontal de la candidata | — | 0 en los seis anchos, inicio y desplazamiento |

La cabecera de esta base mide 233 px en escritorio, con un spacer de 44 px. La página comienza en Y=253: margen local 209 px + spacer existente. El retorno contextual y el padding llevan ambas columnas a Y=335. En 1440 el contenido empieza en X=84; en 1920, X=324. Esta compensación es específica de la base y **debe reconciliarse**, no arrastrarse a la cabecera en flujo del nuevo main.

## Verificación y procedencia

| Ejecución | Resultado | Procedencia y alcance |
| --- | --- | --- |
| next build de aceptación + next start | Salida 0 | Nueva, aplicación final con vista previa social y diálogo corregido; entorno fijo de revisión |
| pnpm typecheck después del build | Salida 0 | Nueva y secuencial; incluye tipos generados de Next |
| pnpm lint final | Salida 0 | Nueva; advertencia heredada de `_body` sin usar en ActivationBootstrap.test.tsx |
| Jest focal | 35/35, tres suites | Nueva ejecución: 28 casos previos de metadata/teléfono, un nuevo caso de origen local y seis del nuevo contexto social; cobertura agregada desactivada para esta selección, sin cambiar umbrales/configuración |
| Recorridos principales | 19/19 | Nueva ejecución definitiva; `interactions.json` enumera cada recorrido |
| Recomendaciones | Dos viewports | Sondeos nuevos a 390/1440: overlay sobre cabecera, foco/Escape y compra de variante a 31000 |
| Public smoke final completo | 14/14, retries=0 | Nueva y definitiva; 0 skipped/flaky. Runner y specs de la base intactos; contenedor efímero propio, código de aplicación comparado por SHA-256 con la candidata |
| Cierre de smoke | Puerto 3234 cerrado | Nueva; contenedor efímero eliminado por el runner |
| Capturas / offline | 24 capturas / 12 pares + estados | Nuevas; el test del paquete recorre los seis anchos y las dos posiciones sin red |
| Referencias de Social UI | Reutilizadas como contexto | Solo informes y diffs de fuente; sus resultados no se suman a esta aceptación |
| Combinación con main 499c0d1 | Pendiente | No ejecutada; esta validación no certifica el árbol combinado |

Los 19 recorridos cubren: simple y persistencia; varias variantes/selección obligatoria/precio/WhatsApp/agotada/cantidad y límite; variante única; agotado simple; galería estable sin autoplay, teclado, foco y Escape; swipe; imagen única/ausente/fallida; descripción y especificaciones por teclado; vacío/invitación; todas las variantes agotadas y comida; reseñas con fallo de filtro y recuperación; vista previa social separada; puerta de seguir anónima; cierre de opciones; diálogo de reseña autenticado sin envío y scroll restaurado; compartir manual/cancelación; retorno directo/catálogo/grupo/sección y atrás/adelante. Los sondeos de recomendaciones se informan aparte, sin inflar esa cuenta.

Diagnósticos conservados por separado: la primera metadata asumía origen público aunque el runner fijaba uno local; se fijó el origen en el test y se añadió su caso local. El constructor táctil inicial del harness estaba incompleto y se sustituyó por input táctil de Chromium. El capturador esperaba imágenes lejanas con lazy loading y se acotó a imágenes visibles. La prueba de imagen única detectó un contenedor semántico de diálogo sin dimensiones y se corrigió la aplicación, manteniendo la assertion. La reseña sintética tenía un ID incompatible con el regex CUID del endpoint; se corrigieron los IDs del fixture, sin modificar endpoint ni assertions. Un test nuevo esperaba datetime en minúscula aunque el serializador React produce dateTime; se corrigió esa expectativa conservando el valor exacto. Una corrida de tipos coincidió con la limpieza de .next/types del build; la corrida secuencial definitiva pasa. No se atribuyen esos diagnósticos a fallos heredados del producto.

Avisos del entorno sin integraciones: Upstash ausente en ambos builds aislados. No se copió una credencial real para eliminarlos. La advertencia `_body` se comprobó también en el build de la base; no se cambió ese archivo.

## Reconciliación con main publicado 499c0d1

| Punto | Estado de esta candidata | Trabajo en el futuro worktree combinado |
| --- | --- | --- |
| Cabecera y margen superior | Cabecera/layout intactos de 00922e3; margen local 209 px dependiente de altura 233 + spacer 44 | Conservar la cabecera en flujo y categorías compactas de main; retirar/recalcular la compensación de productDetail.module.css y medir 768/769/1440/1920. El page.tsx de main ya retiró sm:mt-40 |
| AddFavorites | Archivo compartido intacto; este consumidor pasa accessibleLabel y activa aria-pressed, target 44 px y aislamiento local | Conservar el estado derivado del store, nombre por defecto, aria-pressed, icono decorativo y retirada del z-index global publicados en main. Evitar reintroducir la implementación anterior |
| ProductCard y recomendaciones | ProductCard intacto; composición local de grid, máximo por tarjeta y isolation | Conservar isolate en todas las tarjetas publicado por Social UI. Mantener el portal de opciones fuera de ese contexto. Los sondeos locales pasan; repetir sobre el árbol combinado |
| Diálogos | Galería/reseña en portal Headless UI, z=100; opciones usa el foco existente y z=50; recomendaciones conservan portal | Verificar overlay/foco frente a cabecera en flujo, filtros, barra inferior y favoritos del árbol combinado; no sustituir los portales por modales dentro de tarjetas aisladas |
| Comercio | Hook, stores y validadores sin cambios; WhatsApp de detalle lee precio efectivo seleccionado; slot de consulta opcional en modal | Conservar ambos contratos y ejecutar simple/varias/única/agotado, cantidad/persistencia/precio/WhatsApp tanto en detalle como tarjetas |
| Navegación | buildProfileUrl intacto; from=profile-products, group/section conservados; acceso directo al negocio; historial verificado | Conservar la entrada Inicio/Productos y las URLs explícitas publicadas por Social UI. Repetir enlaces de grupos/subgrupos/secciones y regreso por historial |
| Pruebas compartidas | Public smoke de 00922e3 sin ninguna modificación; metadata adaptada a la carga secundaria | Partir de los specs actualizados de main para guía/restaurante/perfil; mantener las assertions comerciales de producto e integrar los casos focales propios |

No se incorporaron commits parciales ni se siguió una rama móvil. El nuevo main y su árbol se inspeccionaron solo para coordinar. Los servicios ajenos 3228/3229/3230 y las bases 5542/5543 permanecen intactos.

## Preview y cierre

Preview candidata activa: **http://127.0.0.1:3232/producto/zenshorts-review-local**. Base comparativa activa: **http://127.0.0.1:3233/producto/zenshorts-review-local**. PostgreSQL propio en 5544.

Reiniciar la candidata, desde su worktree y con la base aún encendida:

```bash
node scripts/product-detail/environment.mjs start
```

Preparación completa de una máquina/base nueva y todos los comandos: [scripts/product-detail/README.md](../../scripts/product-detail/README.md). Para reabrir la base comparativa existente: `cd /tmp/myckeo-product-baseline` y `node scripts/product-detail/environment.mjs command pnpm exec next start --hostname 127.0.0.1 --port 3233`.

PID observados al entregar: candidata **214170**, base **198313**. Para detener únicamente esas apps, confirmar los PID con `ss -ltnp`, luego `kill -TERM 214170` y, si se desea detener la base comparativa, `kill -TERM 198313`. No usar pkill general. Después, solo si se desea descartar los datos sintéticos, `node scripts/product-detail/database.mjs stop` valida propiedad y detiene únicamente su contenedor. El comparador offline sigue funcionando sin esos procesos.

Pendientes editoriales, separados de UI: [listado editorial](./product-detail-premium-v1-20261201-editorial.md). Pendiente de producto: aprobación visual de esta candidata y aceptación posterior del árbol combinado. No queda un bloqueo local de implementación o pruebas.
