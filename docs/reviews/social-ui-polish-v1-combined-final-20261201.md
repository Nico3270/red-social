# Social UI Polish V1 — candidata combinada final

Estado: **MYCKEO_SOCIAL_UI_POLISH_V1_COMBINED_FINAL_READY_FOR_REVIEW**. El SHA final completo, los padres del merge, el árbol y los archivos modificados constan en delivery.json del paquete. Extraer y abrir index.html, sin servidor ni red.

## Base y aislamiento

Base main utilizada: `00922e3b1ef197ebe314dc49a39a0fa7e6420de8`, verificada directamente en origin antes de crear la candidata. UI aprobada: `6b17b6d2d8fac5f8c1dbd4f8315c251d39b51e0d`. Rama: `review/social-ui-polish-v1-final-20261201`. Worktree: `/home/nico/worktrees/myckeo-social-ui-polish-v1-final-20261201`.

El merge local `f774af7` conserva los cinco commits UI originales, su historia y su rama. Los cambios de aplicación posteriores están en `9668e5a`; la reconciliación de specs, en `4a2a78d`. No se adelantó main, no se hizo push ni despliegue. La infraestructura de main —workflow, runner, guardas, schema bootstrap, fixtures, calentamiento, aislamiento de integraciones, validación del informe y cierre— permanece sin diferencias. No se tocaron ni detuvieron los servicios de otros worktrees.

Las comprobaciones visuales usan puerto propio 3230 y una copia de la base sintética previa en un contenedor propio, puerto 5543. El smoke aprovisiona otro PostgreSQL 16 efímero con tmpfs, identidad y namespace nuevos y puerto de aplicación propio 3231; lo elimina al terminar. No se usa base comercial ni transporte de mensajes, pedidos, reservas o registros reales.

## Cuatro ajustes y su demostración

| Hallazgo | Causa demostrada | Corrección y evidencia |
| --- | --- | --- |
| Corazón sobre Bebidas al hacer scroll móvil | En 390, x=343/y=81,5 alcanzaba el favorito. Sus dos ancestros z=20 escapaban de una tarjeta sin contexto de apilamiento al terminar la animación; la barra tenía z=10 | isolation:isolate en las tarjetas, retirada del z-index global del botón. No se elevaron barra/cabecera. Clic real en el mismo punto selecciona Bebidas, cambia group a grupo-1 y no marca favorito. Favoritos funciona y persiste al recargar cuando la tarjeta está expuesta. Elegir abre su diálogo por encima de filtros/cabecera; Escape lo cierra. |
| Ausencia social retrasa oferta | Inicio renderizaba primero una sección social vacía con la misma columna de 620 px que una publicación | Oferta primero si no hay publicaciones elegibles; aviso secundario de una línea, debajo. Sin columna reservada a la ausencia. Un producto único conserva un límite de 420 px. Con publicación y oferta permanece la composición mixta aprobada. Publicación sin oferta ocupa el recorrido social; vacío total conserva “Aún no hay oferta publicada”. |
| Un negocio por ámbito ocupa una columna estrecha | Masonry elegía columnas por viewport aunque cada ámbito solo tuviera una ficha | Uno o dos resultados usan una ficha horizontal de hasta 800 px con portada de 120×120, identidad, ubicación, seguimiento y contacto existentes. Más resultados usan grid con mínimo de 300 px. Servicios reutiliza el contenedor acotado y su tarjeta existente. No se alteran datos, consultas, ranking, buffers ni cursores. |
| Pie irregular de Productos | Flex wrapping intrínseco en columnas de unos 272 px dependía del ancho de Elegir/Agregar | Grid por ancho disponible con mínimo de 300 px. Pie por ancho de tarjeta: hasta 360 px, precio sobre acciones; más ancho, ambos en fila. Las acciones no se parten por separado. Se conserva la fila móvil aprobada cuando cabe; un precio largo puede llevar acciones a la siguiente fila. No cambia ningún cálculo o handler de variantes/precios/carrito. |

El cambio de Productos y Negocios/Servicios solo sustituye la distribución visual dentro de los mismos grupos geográficos. La ciudad inicial sigue identificada en el título principal, sin otra fila duplicada. Departamento y país tienen encabezados breves al comenzar su contenido. Publicaciones conserva su Masonry, y Para ti conserva la composición y las posiciones aprobadas.

## Medidas y procedencia visual

Mismos datos sintéticos, viewport CSS, escala 1 y DPR 1. Referencias principales: 390 y 1440; 320 para filtros, fila móvil y precios; 1920 para Negocios y Productos. No se repitió la matriz anterior de anchuras. Se tomaron 17 combinaciones de ruta/anchura por fase para los puntos afectados y sus estados adyacentes; se renovaron solo las dos capturas de oferta con un producto tras limitarla a 420 px. Las demás imágenes permanecen válidas y no se presentan como ejecuciones nuevas de la matriz histórica.

| Medida a 1440 CSS px | Antes | Después |
| --- | --- | --- |
| Cabecera portada / perfil | 73 / 133 px | 73 / 133 px |
| Ficha inicial de Negocios | ancho 272, alto 363,125 px | ancho 800, alto 154 px |
| Tarjeta inicial de Productos | ancho 272 px | ancho 370,65625 px |
| Inicio sin publicaciones: posición oferta | x=668; al lado de aviso social de 620 px | x=24; columna principal de hasta 880 px; producto único hasta 420 px |
| Aviso social sin oferta social | alto 157,59375 px | alto 27,5 px, después de la oferta |

La cabecera móvil permanece en 64 px y la barra de grupos queda debajo. Los márgenes y el marco general aprobado no cambiaron: los nuevos JSON de capturas contienen sus rectángulos; las medidas de panel, columnas de Para ti y lectura de 720 px se reutilizan del informe anterior. No se dedujeron medidas CSS a partir de píxeles de capturas.

El comparador final ofrece los cuatro ajustes a pares, Inicio mixto conservado y vacío conservado. Conserva el comparador anterior como archivo histórico identificado. V0 final utiliza los mismos dos IDs legacy del escenario histórico y espera tarjetas resueltas, no el estado de carga. La captura anterior de carga se mantiene en la galería como **V0 transitorio**. `recurrent-confirmed-history-1440.png` sigue etiquetada como **V1 confirmado**, con estado inicial distinto. No se sustituye un escenario por otro.

El recorrido histórico `city-change-and-country-continuity` registró niveles **0 y 1** en navegador. No demuestra el nivel 2 nacional: esa cobertura pertenece a otras pruebas de geografía/continuación. El nombre histórico se conserva como identificador, no como ampliación de la evidencia.

## Aceptación del árbol combinado

Comando local exacto de aceptación: `SMOKE_PORT=3231 bash scripts/run-isolated-smoke.sh --retries=0`; después, `SMOKE_HOST=127.0.0.1 SMOKE_PORT=3231 node scripts/check-smoke-app-stopped.mjs`. Se conservan scripts y configuración de main. Tipos y build de producción se ejecutan dentro del runner, con entorno aislado; lint se ejecutó también por separado. Advertencias existentes: `_body` sin usar y Upstash ausente en el entorno sin integraciones. No hubo fallo de build, tipos o lint.

| Ejecución | Resultado | Procedencia, solapamiento y log |
| --- | --- | --- |
| Primera aceptación combinada | Public smoke 14/14; retries=0; 0 skipped/flaky; salida 0 | Nueva, antes del ajuste final del límite de producto único. public-smoke-acceptance.log. Repetida por un cambio concreto de CSS; no son otros 14 casos únicos. |
| Aceptación final tras ese límite | Public smoke 14/14; retries=0; 0 skipped/flaky; salida 0 | Nueva y definitiva sobre la aplicación final. public-smoke-final.log y public-smoke-results.json. Tipos/build incluidos, fixtures creadas y reutilizadas antes/después, cierre de puerto comprobado y contenedor efímero eliminado. |
| Unitarias focalizadas | 99 aprobadas, 0 fallidas, 8 suites | Nueva ejecución de initialComposition, desktopDiscovery, seenHistory, seenReplay, publicGeography.audit, profile-entry, profile-presentation y page. unit-acceptance.log; cobertura desactivada para esta selección, sin cambiar jest.config.js ni excluir assertions. Son casos ya existentes, no 99 nuevos. |
| Diagnóstico inicial de esa selección | 99 aprobadas; proceso falló por umbral agregado de cobertura | unit-tests.log: 76,43% statements, 65,67% branches con el umbral global 80%. Se conserva el resultado. No se afirma cobertura global aprobada ni se baja el umbral. |
| Aserción heredada ejecutada separadamente | 16 aprobadas, 1 fallida | inherited-assertion.log. El test ya esperaba dos coincidencias textuales en base 8c99f97, que contiene una llamada centralizada y dos consumidores. Aplicación, test y configuración no se alteran para satisfacerla. |
| Interacciones de los cuatro ajustes | 24 comprobaciones focalizadas | interactions-after.json. Incluye clic de filtro, favoritos persistidos, diálogos, cuatro combinaciones de contenido de Inicio, fila móvil, precios largos, ámbitos ordenados sin duplicados y servicios escasos. Separadas del inventario Public smoke. |
| Evidencia anterior | 171 unitarias focalizadas; 22 casos navegador; 28 combinaciones incluidas en esos 22 | Reutilizada y conservada en approved-v1. No se suma a los 99 ni se declara una nueva ejecución. Su regresión ampliada de 85/1 conserva procedencia histórica. |

El primer harness visual asumió que el negocio vacío pasaba por Landing; falló al buscar data-profile-home. Se corrigió la comprobación para exigir el estado vacío existente fuera de ese componente, sin cambiar aplicación ni ocultar una aserción. Un segundo diagnóstico detectó que el propio harness intentaba medir un aside ausente tras haber comprobado correctamente su ausencia; se corrigió esa medición, conservando la aserción. Ambos logs diagnósticos se conservan por separado. La última ejecución es la que sustenta la aceptación interactiva.

## Reconciliación de specs e inventario

El inventario Public smoke se mantiene en **14**: business-guide 1, catalog-groups 4, isolation-contract 3, product-detail 1, restaurant-premium 3 y traditional-profile 2. No se elimina ninguna comprobación comercial para obtener verde, ni se añaden casos ocultos al contador esperado.

| Spec actual de main | Delta autorizado |
| --- | --- |
| business-guide.spec.ts | Comprobar la ayuda cerrada y abrirla; abrirla de nuevo tras volver desde Productos. Conserva navegación directa, atajos, selección del preset, resultado real, href de detalle, contexto y entrada al catálogo. |
| restaurant-premium.spec.ts | Entrada general con Inicio activo y Menú inactivo; Inicio explícito se abre por URL. Conserva después Menú, WhatsApp contextual, grupo explícito, catálogo completo, productos sin grupo, variantes, precio 12500, agregado, historial y regreso desde detalle. |
| traditional-profile.spec.ts | Añade nombre accesible del favorito, aria-pressed false→true y persistencia en recarga dentro del caso existente. Conserva filtro de sección, URL, retorno e historial. |
| product-detail.spec.ts | Sin cambios. Pasó conservando precio, WhatsApp, agregado y persistencia de carrito. |

catalog-flow, catalog-groups, isolation-contract, bootstrap y aceptación del número de resultados se mantienen sin diferencias de main. El restaurante sintético de comparación conserva **19 productos, cuatro grupos y seis fuera de grupos**, medidos por lectura en la copia aislada; inventory-final.json enumera IDs. El smoke usa sus propias fixtures pequeñas para probar contratos, no hardcodea ese inventario de referencia en la aplicación. La lectura pública anterior se reutiliza, sin nueva escritura ni auditoría pública.

La migración del historial, claves de caché y hash de ámbitos no se modificaron en estos cuatro ajustes. Se mantienen las pruebas de preferencias conservadas, recuperación por fuente y cursores, ahora ejecutadas en el árbol combinado. La política de primera carga del commit 4025daf permanece igual: secundaria no bloquea contenido social elegible; una primaria colgada sigue limitada por el plazo de 12 segundos que no cancela el transporte. No se afirma una nueva medición de latencia en esta entrega.

## Revisión pendiente y arranque

Pendiente aprobación visual concreta de las fichas horizontales, el pie de Productos, la prioridad de oferta sin publicaciones y el filtro libre de superposición. La integración en main y su aceptación posterior no están ejecutadas ni autorizadas por esta entrega. Una aprobación de esta candidata no valida otros cambios futuros de main.

La candidata queda accesible en `http://localhost:3230`. Con el entorno sintético preparado en esta sesión, el arranque exacto es: `set -a; source /tmp/myckeo-social-final-20261201.env.local; set +a; pnpm exec next start --hostname 127.0.0.1 --port 3230`, ejecutado dentro del worktree final. La base visual propia debe seguir encendida. Ese entorno no se incluye en el paquete; visualizar el ZIP no lo necesita.

Los contenidos editoriales, placeholders y enlaces pendientes del informe previo siguen documentados como tales; no se corrigieron datos comerciales. No se enviaron mensajes, pedidos, reservas ni registros reales. El paquete incluye únicamente PNG, recursos locales, deltas, informes y evidencias seleccionadas; ningún entorno, secreto, base, node_modules o .next.
