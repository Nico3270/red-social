# MYCKEO — Business Profile Conversion Premium V1

**Prototipo local para revisión visual.** Base publicada verificada: `e0409fecf08dc1eda80190df3c1839d0d8233559`. Sin push, merge ni despliegue.

Rama: `prototype/business-profile-conversion-premium-v1-20261126`.
Worktree: `/home/nico/worktrees/myckeo-business-profile-premium-v1-20261126`.
El SHA local definitivo se entrega al cerrar la tarea y en `revision.json` del ZIP.

[Comparador offline](index.html) · [Revisión editorial separada](EDITORIAL.md) · [Fuente pública inspeccionada](https://myckeo.com/perfil/parrilla-internacional-tunja-tunja-r3jq).

## Diagnóstico priorizado

| Prioridad | Problema comprobado | Naturaleza / causa | Respuesta de la propuesta |
| --- | --- | --- | --- |
| P1 | WhatsApp está dentro de «Info y contacto», aunque hay un teléfono válido. | Fricción comercial; evidencia pública móvil y escritorio, sin enviar mensajes. | Contacto visible en el encabezado. Reserva mantiene su destino y habilitación real. |
| P1 | Dos controles «Todo» consecutivos representan sistemas diferentes. | Claridad: los grupos editoriales destacan referencias; las secciones filtran por tipo. Las cuatro agrupaciones contienen 15 asignaciones, 13 productos únicos; **seis de los 19 productos no están agrupados**. | Conservar ambos contratos: grupos siempre accesibles y filtros en «Tipo de producto». «Primero: Bebidas» explica el destaque, sin ocultar el resto del catálogo. |
| P1 | No hay compartir público reutilizable con copia segura. | La implementación de compartir de /dashboard/qr pertenece al QR del propietario y solo contempla API nativa; Interactions no implementa un recurso de compartir perfiles. | Botón público con URL canónica, Web Share, copia y enlace seleccionable si no hay permiso/API. |
| P1 | La selección de catálogo podía reinicializarse al salir de Productos. | Estado de presentación y sincronización de URL; no inventario ni ranking. Se conserva el grupo y la sección al regresar. | URL viva como autoridad; selecciones locales integradas con History API de Next 15, sin volver a pedir el render del perfil. Las pestañas conservan navegación y atrás/adelante. No se reescribe la URL al reportar el grupo ya activo. |
| P2 | Nombre y slug compiten; hay acciones de tamaño/peso similares. | Jerarquía visual. La descripción inicial se cortaba por caracteres y el resto exigía abrir otro bloque. | Nombre protagonista, categorías reales, ubicación directa, descripción ampliable. Slug en información secundaria. |
| P2 | A 640–768 px se aplica un margen de escritorio de 160 px aunque sigue la cabecera móvil. | Defecto responsive confirmado por estilo y geometría. | La compensación de escritorio empieza a 769 px únicamente en /perfil/[slug]. |
| P2 | El rail del restaurante usa top:0 dentro de un ancestro overflow-auto. | Sticky referenciado al contenedor equivocado y a la parte superior de la ventana, ocupada por la cabecera. | Documento como desplazamiento vertical; rail debajo de la altura real de la cabecera existente. |
| P2 | Inicio puede mostrar skeletons de servicios indefinidamente: solo se solicitan al entrar en Negocio. Un error HTTP terminaba pareciendo ausencia de servicios. | Estados de interfaz confirmados en código y con fallo local controlado; no se concluye por una captura intermedia. | Entrada compacta a servicios cuando todavía no se han solicitado; carga, vacío real y error diferenciados, con reintento explícito funcional. |
| P2 | Controles de catálogo de 32–36 px. | Accesibilidad táctil en grupos, filtros y acciones de producto del perfil. | Mínimo de 44 px en el ámbito del perfil; sin alterar las tarjetas del feed. |
| Editorial | «Pariila», descripción de publicación de prueba, Lorem ipsum y un enlace social incompleto. | Datos, no defectos CSS ni prueba de negocio ficticio. | Conservados y documentados individualmente en EDITORIAL.md; ninguna mutación remota. |

La propuesta usa un **recorrido heurístico de cinco segundos**, no una prueba con usuarios: nombre/avatar para reconocer; categorías y Menú/Productos/Servicios para encontrar la oferta; ubicación y mapa para situarla; contacto y reserva para actuar; publicaciones y reseñas reales para valorar confianza. No se afirma una mejora medida de conversión.

## Composición y decisiones comerciales

Una portada contenida, avatar reconocible, tipografía legible y superficies blancas con bordes rosados suaves, radios y sombras coherentes con Mobile Premium V2. No se reconstruye el perfil: sus contenidos, guía comercial, pestañas, catálogo, productos y diálogos siguen siendo los existentes.

En el catálogo activo se priorizan WhatsApp y reserva si existe configuración. «Ver menú» aparece al entrar desde otro contenido, sin duplicarlo dentro del propio menú. Seguir, Evalúanos y Cómo llegar tienen un peso secundario. El propietario mantiene Editar perfil y Compartir; se respetan las condiciones de visitante/propietario anteriores para seguimiento, reserva y encuesta.

El mismo encabezado adapta la entrada a menú, productos o servicios usando inventario y modo existentes. Un negocio sin oferta dispone de un estado sobrio, sin reseñas, puntuaciones, horarios o capacidades inventados.

Los grupos mantienen sus relaciones reales y la ordenación destacada existente. Se conservan los seis productos sin grupo y todos los productos recibidos. Los filtros siguen aplicándose sobre sus secciones originales. Cambiar selección no cambia consultas ni paginación; usa el inventario recibido y actualiza los parámetros existentes. Los enlaces profundos siguen cargándose desde la ruta real.

## Comparación equivalente

Referencia y candidata usan el mismo snapshot público del 26/11/2026: 19 productos, 28 publicaciones —20 iniciales y ocho de continuación—, tres servicios, seis reseñas y cuatro grupos. Se conservan medios, autores, valoraciones, variantes y relaciones. Las fotografías públicas se cachean en el harness para reproducir ambas versiones.

| Ancho | Primera tarjeta antes, y | Primera tarjeta después, y |
| --- | ---: | ---: |
| 360 | 899,5 | 785,5 |
| 390 | 845,5 | 757 |
| 430 | 845,5 | 757 |
| 768 | 1211,5 | 832,7 |
| 1440 | 1119 | 919,8 |
| 1920 | 1119 | 919,8 |

Coordenadas del inicio de la tarjeta respecto del viewport, con altura 900 px; no son tiempos de percepción ni métricas de conversión. El nuevo encabezado permite contactar antes de abrir información adicional. El marco del perfil se limita a 1320 px en escritorios amplios.

**36 pares antes/después:** inicio, scroll e información a 360/390/430/768/1440/1920; grupos, variantes, publicaciones y reseñas a 390/1440; tienda, profesional, datos escasos y propietario a 390/1440; además, scroll de tienda en esos dos anchos. Compartir manual, fallback, fin del catálogo y modo agrupado general aportan evidencia focal adicional.

Los escenarios de tienda, profesional y datos escasos son **sintéticos**, con texto explícito. El propietario es una **sesión simulada** sobre la muestra pública; no demuestra una cuenta real. El modo general del catálogo se prueba mediante una adaptación temporal identificada de la misma muestra, sin reclasificar el negocio de producción.

## Contratos conservados

- Feed Mobile Premium V2 y escritorio centrado: archivos de feed, tarjetas y navegación compartida sin cambios; estilos nuevos limitados al contenedor del perfil. Se reutiliza su evidencia publicada, sin una nueva matriz general.
- Geografía, ranking, cursores, vistos, caché, consultas, API, permisos, autenticación, schema y dependencias: sin cambios.
- /perfil/[slug] y parámetros tab/group/section: conservados. «Servicios» presenta la pestaña cuyo identificador histórico sigue siendo negocio.
- Acciones y destinos de reserva, encuesta, edición, producto, variantes, carrito, favoritos, seguimiento y WhatsApp: capacidades existentes.
- Portada y avatar con dimensiones reservadas; portada prioritaria y sizes acorde al ancho real. Presets Cloudinary compartidos intactos. Fallback de encabezado sin bucles.
- Desplazamiento vertical del documento, navegación inferior y cabecera global existentes. Los rails horizontales y los disclosures siguen siendo utilizables por teclado.

[Protección de código y procedencia](source-freeze.json). La metadata de la ruta es **idéntica byte a byte** a la publicada; en esa ruta solo cambian clases de separación responsive.

## Compartir y Open Graph

URL compartida: `https://myckeo.com/perfil/parrilla-internacional-tunja-tunja-r3jq`, independiente de pestaña, grupo, filtros, hash o parámetros de campaña.

Se verifican la API nativa simulada, copiar, cancelación sin copia, denegación de portapapeles, alternativa manual, foco y cierre por Escape. No hay login ni servicio de seguimiento añadido. La prueba no acredita una hoja nativa en un teléfono físico.

La página pública entrega canonical/og:url correctos, título y descripción reales, y portada HTTP 200 de 1536 × 768. La metadata existente declara una entrega OG de 1200 × 630; no se cambian presets ni se inventan valoraciones. No se ha probado el crawler privado ni la caché de vista previa de WhatsApp/Facebook. [Lectura OG](open-graph-image.json).

## Verificación y límites

El resultado consolidado, los comandos y los logs finales están en [verification-summary.json](verification-summary.json), unit-final.txt, playwright-accepted.txt, playwright-navigation-stable.txt, lint.txt, typecheck.txt y build.txt.

- Unitarias: helpers de enlaces, contacto, canónica y prioridades; contrato existente de ruta/visibilidad/metadata.
- Navegador: identidad, guía/entrada, grupos, secciones, URL/historial, compartir, variantes/cart local, negocio escaso, verticales, propietario simulado, seis anchos, error/reintento y fallback.
- Casos adicionales: catálogo agrupado general y continuación, sin pérdidas ni duplicados y último control accesible sobre la barra inferior.
- La navegación de grupos y retorno de pestañas se repite tres veces. Las comprobaciones esperan la hidratación y el destino terminado; el servidor de desarrollo puede compilar rutas durante la inspección. Los intentos de instrumentación y los fallos anteriores al ajuste se conservan separados del resultado final.
- Build de aplicación real en PostgreSQL propio desechable y vacío; 62 páginas estáticas comunes. La diferencia frente a los builds anteriores con seeds refleja datos de prueba, no eliminación de rutas. HTTP externo bloqueado y credenciales temporales nuevas; no se cargó configuración de producción.
- Chromium de escritorio con viewports móviles; **Safari iOS y Chrome Android físicos no probados**, ni teclado/hoja de compartir nativos ni reproducción H.264 física.
- Las tarjetas reutilizadas del perfil conservan el encuadre actual; una fotografía vertical puede recortarse en su marco, visible en la tienda sintética. No se modificó globalmente ProductCard ni su preset.
- No se midió Core Web Vitals de producción. El cacheado del harness no permite afirmar ganancias de red/CDN. Se comprueban dimensiones, overflow, foco y estabilidad del marco ante fallo.
- Las advertencias heredadas de Next/Image sobre el padre picture del producto aparecen también en la referencia; no se cambió globalmente ProductCard para silenciarlas. Lint mantiene la advertencia heredada de _body.
- No se han enviado mensajes, pedidos, reservas, registros o encuestas. El carrito/favoritos son estado local del navegador. No se realizó login real ni se probó una escritura de propietario.

Se mantienen como pendientes históricos el contenido de prueba persistido, Public smoke pendiente, cursor eliminado y aceptación física. No se repite la matriz PostgreSQL.

## Abrir el prototipo

En el worktree funcional:

```bash
cd /home/nico/worktrees/myckeo-business-profile-premium-v1-20261126
node e2e/business-profile-premium/prepare-runtime.cjs
```

Abrir `http://127.0.0.1:3471/perfil/parrilla-internacional-tunja-tunja-r3jq`. El launcher escucha solo loopback y utiliza memoria y fronteras de prueba; no es una preview pública. El puerto 3400 permanece intacto. Ver e2e/business-profile-premium/README.md para referencia, pruebas, sesiones y límites de revisión manual.

El ZIP se extrae y se abre por **index.html**, sin servidor ni dependencias. No contiene .env, secretos, .next, node_modules o servidores QA.

El launcher se validó además desde una copia nueva, sin caché de la aplicación, en el puerto local 3472: [resultado](launcher-validation.json). El comparador se recorrió con protocolo file:// en los 36 pares: [resultado](comparator-check.json).

El runtime visual sustituye las lecturas del perfil y sus fronteras relacionadas; otros destinos mantienen sus rutas y pueden requerir los datos/servicios normales. No es una réplica completa de producción.

## Recomendación

**GO para revisión visual: MYCKEO_BUSINESS_PROFILE_CONVERSION_PREMIUM_READY_FOR_REVIEW**. La evaluación editorial es independiente del prototipo y requiere confirmaciones concretas del propietario. Esta tarea no autoriza ni ejecuta integración o publicación.
