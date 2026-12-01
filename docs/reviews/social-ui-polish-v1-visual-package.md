# Social UI Polish V1 — paquete de revisión visual y técnica

**Estado de entrega: MYCKEO_SOCIAL_UI_POLISH_V1_VISUAL_REVIEW_PACKAGE_READY.**

La revisión original sigue identificada por `c6edd2a`, `caf11fa`, `70f5f1d`, sobre `8c99f978fff86454f47e6b93c3113e7efb8c6f8e`. Esta entrega añade un ajuste acotado de primera carga y un paquete estático. No se reescriben esos tres commits, no se cambia main y no se integran commits de CI.

## Divergencia registrada al empaquetar

El 1 de diciembre, al cerrar el paquete (20:26 UTC), main remoto se observó en `00922e3b1ef197ebe314dc49a39a0fa7e6420de8`, tras haber estado en la base acordada durante las comprobaciones anteriores. La candidata conserva `8c99f978fff86454f47e6b93c3113e7efb8c6f8e` como base y no absorbió ese avance. No se atribuye ese cambio a un autor o frente sin verificarlo. El paquete registra el SHA remoto observado y esta divergencia; no equivale a una validación del árbol combinado. La futura integración debe revisar ese delta de main por separado.

## Abrir la revisión

Extraer el ZIP y abrir **index.html**. No necesita servidor, conexión, cuenta, instalación ni base de datos. El comparador utiliza PNG locales y JavaScript/CSS incluidos. Los controles del producto están representados por capturas; no son botones operativos del negocio dentro del paquete.

El manifiesto `delivery.json` registra SHA completos, base, estado limpio/sucio del árbol, archivos y procedencia. `deltas/` contiene los tres deltas originales y los posteriores, como parches y HTML legible. `evidence/` conserva los logs seleccionados y las trazas. No se empaquetan archivos de entorno, secretos, bases, node_modules o .next.

Se reutiliza la comparación a 320/390/430/1280/1440/1920, incluida recurrencia. Las capturas nuevas cubren únicamente huecos: pares arriba/scroll de portada y Menú a 1440 y 390, destinos explícitos Menú/grupo/sección, ausencia de oferta y datos escasos, y acciones habilitadas con favoritos seleccionados. La fixture adicional de acciones es UNLISTED y solo existe en la base aislada; no altera los datos del feed ni los pares anteriores.

## Tiempo hasta contenido útil

La evidencia anterior `after-source-probe.json` registraba recepción de fuentes y composición final, pero no el primer pintado. Además, el script retenía publicaciones 2500 ms: no era una medición de transporte sin intervención. Sus solicitudes serializadas se observaron a 7273/10858/11088/11309 ms desde el reloj del script; no equivalen a tiempos de primera tarjeta.

La comprobación focalizada nueva (`load-before.json`, `load-after.json`) mide navegación visible y primera tarjeta local visible, con rectángulo en viewport y opacidad de ancestros >0,8. La navegación medida es el carril desktop identificado por data-discovery-navigation; no es FCP de toda la cabecera ni una medición de interacción de todos los controles. Usa `performance.now()` desde la navegación del documento; el reloj de red es de pared desde justo antes de `goto`, por lo que se presentan como relojes distintos. Son observaciones locales, no percentiles ni un SLO de producción.

Antes del ajuste, sin demora inyectada, navegación 683 ms y primera tarjeta 1112 ms. Con un retraso de 5000 ms aplicado al transporte de servicios, navegación 617 ms y primera tarjeta 6175 ms: publicaciones y productos ya habían respondido, pero la barrera de cuatro fuentes retenía todo. El retraso es simulado; las solicitudes, respuestas, render y serialización pertenecen al transporte local real.

**Corrección separada:** la fuente social debe haberse resuelto (datos, vacío o error) y debe existir contenido elegible para liberar la primera composición. Una fuente secundaria pendiente no puede retenerlo. Si no hay contenido elegible, se espera la resolución de las fuentes para distinguir un vacío verdadero. La elegibilidad mantiene ciudad → departamento → país; una fuente pendiente o fallida no permite adelantar contenido externo. La anchura del carril queda fijada desde el primer contenido, y los errores tardíos se añaden al final del contenido para no desplazar tarjetas ya expuestas.

Con productos rápidos y publicaciones lentas se conserva la espera social inicial; no se plantan productos en posiciones que luego deban cambiar de sitio. El caso de orden productos a 50 ms/publicaciones a 1200 ms procede de la simulación controlada original, y las nuevas pruebas de la barrera comprueban la misma precedencia. No se presenta ese orden como una captura de red real: en este transporte las acciones salieron serializadas, empezando por publicaciones.

El plazo de **12000 ms empieza al ejecutar la función de consulta del cliente y crear el envoltorio de la promesa**, después de invocar el stub de Server Action, no cuando su petición consigue salir de la cola de red. Las cuatro funciones pueden haber empezado sus temporizadores mientras las peticiones salen una a una. Por eso una acción encolada puede agotar plazo antes de obtener transporte. El vencimiento no cancela la lectura ni desbloquea por sí solo la cola de Next.

Si servicios no responde a tiempo, se conserva el contenido social/comercial local ya mostrado, sus tarjetas, carriles y diálogo abierto; aparece un error recuperable debajo de ese contenido. El reintento vuelve a consultar las fuentes fallidas, sin borrar las páginas válidas ni los stores. El sondeo retiene servicios 13000 ms para comprobar plazo, respuesta tardía ignorada y recuperación tras liberar el transporte. Mientras una acción real siga sin responder, sus reintentos pueden continuar encolados: es un límite conocido del transporte actual.

**No se considera una buena experiencia esperar 12 segundos a un error.** El ajuste elimina la retención por fuentes secundarias; no soluciona una fuente social primaria completamente colgada ni garantiza latencia de producción. La navegación aparece antes del contenido y sigue disponible. Una evolución hacia transporte cancelable/paralelo requiere un cambio separado y no se ha introducido en esta entrega.

Resultados posteriores: sin demora inyectada, navegación 1051 ms y primera tarjeta 1386 ms (variación local frente a 1112 ms previos; no se afirma una mejora estadística). Con la misma retención secundaria de 5000 ms, navegación 785 ms y primera tarjeta 971 ms, frente a 6175 ms antes. Con servicios retenido 13000 ms, navegación 949 ms y primera tarjeta 1246 ms; los temporizadores de servicios/negocios vencieron cerca de 12886/12907 ms. La petición de negocios salió después, a 14467 ms del reloj de red: ya había consumido su plazo en cola.

Al observar el error tardío, la publicación conservó exactamente x=320, y=141, ancho=720, alto=535 y el mismo nodo de diálogo. Tras pulsar reintento, el desplazamiento explícito al botón del pie dejó scrollY=1663 y y=-1522 para la tarjeta: su posición documental seguía siendo 141. No es un salto por llegada de datos. La respuesta retenida se liberó y los reintentos enviaron nuevas lecturas de servicios/negocios; se conservaron las páginas válidas. Las trazas completas están en `load-after.json`.

## Contabilidad de pruebas (ejecuciones, no sumas acumuladas)

Leyenda de suites: A initialComposition; B desktopDiscovery; C seenHistory; D actions/seenReplay; E actions/publicGeography.audit; F actions/getFeedData; G actions/getFeedDataByCategory; H helpers/profile-entry; I app/(catalogo)/perfil/[slug]/page; J helpers/profile-presentation; K businessEntry; L seo/product-metadata; M seo/structured-data; N seo/robots; O actions/perfil/getInfoPerfilSlugNegocio. Todas con sufijo `.test.ts` y bajo src; las rutas exactas constan en cada log.

| Ejecución | Suites realmente ejecutadas | Aprobadas / fallidas | Solapamiento y procedencia | Log |
| --- | --- | --- | --- | --- |
| Política inicial | A B C D E (5) | 44 / 0 | Reutilizada; subconjunto de la ejecución de 68 y de la focalizada final, con versión anterior de D | policy-tests.log |
| Regresiones iniciales | A B C D E F G H (8) | 68 / 0 | Reutilizada; todas estas suites están en las 14 finales; D recibió después tres casos de recuperación comercial | regressions.log |
| Ruta de perfil | I (1) | 31 / 0 | Reutilizada; incluida íntegramente en las 171 | profile-route-tests.log |
| Regresión ampliada | O J K L M N (6: cinco pasan y una falla) | 85 / 1 | Reutilizada; J–N se solapan con la focalizada. O contiene 16 aprobadas y la aserción fallida; no formaba parte de la selección focalizada anterior. El patrón escrito para I no la ejecutó en esta corrida; su ejecución efectiva está en el log de 31 | profile-regressions.log |
| Recuperación comercial | D E (2) | 29 / 0 | Reutilizada; ya incluida en las 171; no son 29 casos adicionales | commercial-recovery-tests.log |
| Focalizada final del informe anterior | A–N (14) | 171 / 0 | Reutilizada, conjunto de referencia; 68/31/85 no se suman a este número | final-focused-tests.log |
| Ajuste de primera carga de esta entrega | A B (2) | 18 / 0 | Nueva: repite 14 casos existentes y añade cuatro. No es una ejecución completa de 175 pruebas ni convierte la ampliada en verde | review-load-tests.log |
| Navegador anterior | 5 harnesses propios | 22 / 0 | Reutilizados: principal 10, continuación 2, comercio 3, layout 4, edge 3 | browser/continuation/commerce/layout/edge-verification.json |
| Combinaciones de anchura/ruta | Una comprobación dentro del harness layout | 28 / 0 desbordamientos | Incluida en los 22 casos: no son otras 28 pruebas independientes | layout-verification.json |
| Primera carga: brecha previa y corrección | Sondeo focalizado | 2 observaciones antes; 3 después | Nuevo. Medición local normal, demora secundaria inyectada y vencimiento/reintento con diálogo; no repetición de la matriz | load-before.json / load-after.json |

Los casos de captura nuevos aportan evidencia visual, no se suman como pruebas unitarias. La apertura del ZIP extraído sin conexión se registra aparte en `offline-validation.json`.

## Procedencia de la aserción heredada

En la propia base `8c99f97`, `getInfoPerfilSlugNegocio.test.ts` exige dos coincidencias textuales de `getInfoPerfilBySlugNegocio(slug)`. Esa misma base ya centraliza una llamada en `getProfilePageData`; la página y `generateMetadata` invocan el helper. Hay dos consumidores en ejecución y una sola coincidencia del texto buscado. La candidata no introdujo esa discrepancia.

El test, `src/actions/perfil/getInfoPerfilSlugNegocio.ts` y `jest.config.js` permanecen sin cambios desde la base. El delta de `app/(catalogo)/perfil/[slug]/page.tsx` contiene únicamente tres ajustes de márgenes/clases, sin alterar helper ni consumidores. `evidence/inherited-failure-provenance.json` registra hashes y deltas para verificarlo. No hay skip, cambio de expectativa, exclusión nueva ni duplicación artificial de lógica. El fallo sigue visible en la regresión ampliada; las suites focalizadas aprobadas siguen siendo una selección distinta.

## Decisiones visuales pendientes de aprobación

- Panel izquierdo blanco sobre fondo gris claro existente, borde rosado discreto y selección con acento de marca; 208/224 px según viewport.
- Una publicación de hasta 720 px se centra dentro del carril principal de 816/920 px; el comercio aprovecha la anchura adicional en parejas. No se estira el texto social para rellenar el carril. El lateral mide 280/304/320 px.
- La cabecera global permanece sticky en escritorio; las categorías de detalle ocupan una fila compacta. La portada e identidad del negocio se desplazan. El carril de grupos queda debajo de la altura real de cabecera. En móvil se conservan cabecera fija y navegación inferior.
- Inicio abre una publicación disponible, no un contador presentado como actualidad, con hasta dos productos y reseña si se cargó. Menú/catálogo y WhatsApp siguen siendo principales.
- Seguir, Evalúanos y Cómo llegar son secundarios con borde, texto e icono; no compiten al mismo peso que Menú/WhatsApp. Los controles condicionales se muestran solo cuando sus datos habilitan el recorrido. Las capturas de acciones usan esa fixture explícita.
- Sin publicaciones se indica la ausencia y se conserva la oferta; sin oferta se muestra un vacío honesto. Un profesional puede mostrar su servicio sin productos. No se inventan actividad, fechas o reseñas.

## Historial, cursores y cachés

La migración V0→V1 conserva ciudad, departamento, coordenadas, preferencias y secciones mediante la copia del estado y la persistencia de esos mismos campos. Los IDs antiguos quedan acotados como legacy y no se fingen impresiones recientes; carrito y favoritos pertenecen a otros stores. `seenHistory.test.ts` y el caso de navegador recibidos/expuestos ya comprueban conservación de preferencias; se reutilizan.

El cursor sigue usando `fg2.` y versión 2, con `replayedTiers` opcional. Sin allowSeenReplay el hash de ámbito permanece compatible con la base. Al habilitar recuperación se añade `social-replay-v1` al hash: un cursor anterior para otro contrato se rechaza explícitamente con “Cursor de feed inválido o de otra selección”, sin consumir ni omitir silenciosamente páginas. La recuperación nunca reinicia una continuación comenzada, mantiene buffers pendientes y no altera las exclusiones congeladas del cursor; se apoya en D/E/B ya verificadas.

Los cachés TanStack son de memoria (sin persistencia de páginas entre visitas). La clave conserva tipo, categoría, ciudad/departamento, usuario, coordenadas, preferencias, secciones y follows. Respecto a la base se retiró el componente de ciclo del reciclado global, de modo que esas claves antiguas no coinciden; las páginas de los tres commits de revisión sí siguen siendo válidas para el ajuste de carga, que no cambia ni cursores ni DTOs. No se borra localStorage para invalidar cachés. Un rechazo de cursor exige reiniciar ese recorrido; el reintento de una continuación con cursor inválido no lo convierte automáticamente a otro ámbito.

## Coordinación posterior con Public smoke CI

No se modifican sus worktrees, archivos, fixtures, configuración o procesos y no se afirma que Public smoke pase sobre un árbol combinado.

| Spec de la base de esta candidata | Reconciliación posterior |
| --- | --- |
| business-guide.spec.ts | Espera guía/entry/preset visibles inmediatamente. Inicio ahora prioriza contenido y la ayuda está en un details. Abrir la ayuda y, cuando corresponda, el panel de atajos antes de comprobar resultados. Conservar resultados, contexto y navegación hacia catálogo; no limitar el test a encontrar un botón. |
| restaurant-premium.spec.ts | Ajustar el supuesto de entrada general: Inicio mixto. Las URLs explícitas productos/group/section deben seguir entrando al menú y conservar contexto e historial. La etiqueta Menú ya existía en la base 8c99; no es un cambio introducido por esta entrega. Conservar inventario, productos sin grupo, variantes, precio y carrito. |
| traditional-profile.spec.ts | La pestaña Productos sigue existiendo para tienda tradicional y los links con sección mantienen su contrato. No se identificó necesidad de debilitar esas aserciones. Revisar únicamente supuestos sobre contenido/guía inicial y nombres accesibles de favoritos si se añaden. |
| product-detail.spec.ts | Sus testids de WhatsApp, carrito y confirmación no se modificaron. La cabecera es más compacta y favoritos siempre tiene nombre/estado; no hay motivo para retirar la prueba de agregado. Verificar precio, variante y persistencia al combinar ramas. |

Favoritos tiene nombre estable “Guardar [producto] en favoritos” y aria-pressed siempre definido, también fuera del feed. Una prueba debe comprobar nombre y transición false/true, no depender de un botón sin nombre. Las decisiones de producto y las aserciones originales de inventario, precios, variantes, carrito, historial y enlaces directos deben conservarse en la futura integración. Los seis fallos del frente paralelo no se declaran resueltos aquí.
