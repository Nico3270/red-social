# MYCKEO — Business Profile Final Release Candidate

Revisión focalizada del 30/11/2026. Continúa el Premium aprobado; no introduce otro diseño ni publica cambios. El SHA final se registra en `revision.json` del ZIP y en la entrega. Las cifras definitivas de validación están en [verification-summary.json](business-profile-final-evidence/verification-summary.json).

## 1. Estado real de Git y producción

Repositorio `Nico3270/red-social`. Al iniciar esta continuación, `main`, `origin/main` y el HEAD remoto apuntan a `e0409fecf08dc1eda80190df3c1839d0d8233559`. Vercel confirma ese SHA, rama `main`, estado READY y alias `myckeo.com` para `dpl_ECUkgMV6BQEBmuQaj8mVaxSqYb5c`. La comprobación del proyecto también identifica ese deployment como producción.

La rama Premium comienza en `ddb475c76dce548a3f2e23adaa87349615e0193e`, un commit sobre producción. Había cambios sin confirmar en cuatro componentes, un hook horizontal y sus pruebas; no había un commit posterior en esta rama. Se preservaron y completaron. El caché de medios local preexistente se conserva y ahora está ignorado, sin incluirlo en la aplicación.

Los doce worktrees se inventariaron antes de editar. La comparación final registra HEAD, estado y hashes de los archivos pendientes de los demás worktrees. No se ejecutaron reset, clean, force push, merge ni despliegue.

## 2. Commit del usuario localizado

`d6b5bd9dcbab70c8f1f9f0470ca0fddc4e606549`, «Nueva version 27 de noviembre», está en `feat/premium-product-form-navigation`, en `/home/nico/red-social` y en la rama remota homónima. No está en `origin/main` ni en el deployment público.

Es una línea distinta: su ancestro común con la candidata es `6e849626c6b3e77266bacf8dd9d5d69532395a51`. Incluye cambios de formularios, administración, inventario, permisos, endpoints y Prisma ajenos a este cierre. No se incorporó ni sobrescribió. Integrarlo requiere una comparación propia con el feed aprobado actual.

## 3. Qué está publicado

La producción inspeccionada conserva el feed de escritorio de tres columnas, navegación lateral, tarjetas, fotografías, precios y acciones comerciales compactas; la navegación inferior móvil colorida; favoritos, seguimiento, ranking y distribución geográfica. El perfil público ya presenta los 19 productos, grupos, publicaciones, reseñas y los destinos configurados de reservas y encuestas.

«Crear» es contextual: para una cuenta personal abre el diálogo de creación de contenido. «Tengo un negocio» permanece en el panel de Perfil y dirige a `/config/completePerfil?negocio=1`. En una sesión anónima real, ese destino redirige a `/auth/new-account?tipo=negocio` y responde 200. Las rutas de cuentas personales, incompletas y propietarias se verifican además mediante contratos unitarios y sesiones sintéticas de presentación; no se inició una sesión real del propietario.

## 4. Qué sigue siendo exclusivo del Premium

La identidad comercial aprobada, WhatsApp visible, reserva contextual, secundarios Seguir/Evalúanos, compartir, descripción ampliable e información de contacto pertenecen al commit Premium. También su presentación de restaurante, tienda, profesional y pocos datos, los grupos destacados sin excluir el resto del catálogo y los filtros separados por tipo de producto.

Este cierre añade solo correcciones de navegación y el acabado acotado del scroll del feed. No cambia consultas, endpoints, permisos, esquema, inventario, ranking, cursores ni habilitación de funciones.

## 5. Defectos reproducidos

- En el Premium aprobado, Publicaciones aparece parcialmente fuera del contenedor y Reseñas puede quedar completamente oculta, aunque su contenido esté abierto. Los grupos y tipos de producto pueden presentar el mismo problema con una selección profunda.
- Servicios → Inicio elimina `tab=inicio`; el destino sin parámetros puede restaurar Menú. La navegación de historial también debe leer la URL actual, en lugar de depender exclusivamente de props de servidor cacheadas.
- A 320 px, la fecha y «Ver publicaciones» del teaser de Inicio fuerzan un documento de 340 px. Se permite envolver únicamente esa fila; el resultado mide 320 px.
- En el inicio publicado, Chromium con barras nativas visibles muestra una barra horizontal gruesa bajo las pestañas y recorta la siguiente opción. Es scroll del DOM de Myckeo.

El círculo negro superior derecho **no se reproduce** en Chromium limpio, sin extensiones ni perfil persistente. La inspección de elementos bajo el selector, controles fijos e iframes no encuentra ese widget ni una superposición negra. No es un defecto de Myckeo confirmado en esta sesión. Su origen exacto en las capturas ajenas no puede atribuirse a una extensión o herramienta concreta sin sus datos de origen; no se cambió la aplicación para ocultarlo.

La repetición de «Descubre cerca de ti», la ciudad seleccionada, «En Tunja» y textos de módulos tiene funciones diferentes: orientación global, preferencia y nivel geográfico del bloque. Se mantiene. Puede revisarse el texto auxiliar de los módulos en una tarea editorial; no se modificaron niveles ni el algoritmo.

## 6. Corrección realizada

`useActiveHorizontalItem` revela el hijo seleccionado cambiando únicamente `scrollLeft` de su contenedor. Usa efecto de layout, movimiento instantáneo y ResizeObserver con limpieza; no utiliza `scrollIntoView`, no toma el foco ni modifica dimensiones. Respeta movimiento reducido y deja al usuario explorar manualmente el carril.

Se aplica a pestañas del perfil, grupos y subgrupos en ambos modos de catálogo, tipos de producto y pestañas del feed. La sección profunda se inicializa desde `section`, sin pasar primero por Todo. Se conserva el teclado de los botones y se añade `aria-pressed` donde faltaba.

La pestaña se resuelve desde `useSearchParams`, también al volver por historial. Inicio conserva un parámetro explícito al seleccionarse; la URL base continúa abriendo el menú comercial por defecto. La URL canónica y el enlace compartido siguen siendo la URL base del negocio.

El teaser social permite envolver su fila de metadatos cuando falta espacio. No se cambia su contenido ni se recortan sus acciones. Las primeras pantallas aprobadas a 390 y 1440 px son idénticas byte por byte en las capturas equivalentes.

Solo en móvil, la barra horizontal del feed pasa a ser fina y usa un tono coherente con la paleta. Sigue visible como señal de desplazamiento; ninguna pestaña se elimina. No se modifican colores de tarjetas, iconos, fotografías ni navegación inferior.

## 7. Capturas equivalentes

[Comparador portable](business-profile-final-evidence/index.html): tres referencias identificadas correctamente: producción `e0409fe`, Premium aprobado `ddb475c` y candidata final. Incluye primeras pantallas, Publicaciones, Reseñas, grupos, filtros y feed.

Las parejas usan 900 px de alto, datos y fotografías congelados iguales y posiciones equivalentes. El scroll del carril es precisamente la diferencia que se revisa. Los escenarios de subgrupos son sintéticos: la referencia real no tiene hijos. No representan inventario nuevo ni funciones habilitadas en producción.

## 8. Validaciones

Anchos: **320, 360, 390, 430, 768, 769, 1440 y 1920 px**. La matriz verifica pulsación repetida, URLs directas, atrás/adelante, CTA interno, grupos, subgrupos sintéticos, `section`, resize, foco, teclado, movimiento reducido y posición vertical. Se conservan las matrices aprobadas ajenas al cambio.

Pruebas unitarias de perfil, metadatos, acceso de negocio, geografía, distribución de escritorio y lecturas de feed: **84 PASS**. La matriz principal terminó con 34/35: el último caso de resize detectó que observar solo la caja de contenido no cubría cambios de padding de un vecino. Se corrigió con `box: "border-box"` y se repitió ese caso completo, incluyendo teclado, foco y movimiento reducido. El resultado consolidado de los 35 escenarios, junto a lint, typecheck y build, está en el JSON de verificación y sus logs.

La aplicación se compila en una copia temporal sin `.env` del proyecto, con claves efímeras, HTTP saliente bloqueado y PostgreSQL vacío propio en `127.0.0.1:55473`. Se utiliza el cliente Prisma ya disponible, sin modificar el esquema del repositorio. Las fixtures de UI sustituyen únicamente fronteras declaradas de lectura y sesión en copias temporales; no son pruebas mutables de producción.

## 9. Inventario y pendientes editoriales

La lectura pública actual coincide con la muestra: **19 productos**, cuatro grupos idénticos, mismos precios, variantes, slugs y secciones. Hay **13 productos únicos agrupados** y estos seis fuera de esos grupos: Pollo en Salsa Criolla; Mojarra Frita; Chuleta de pollo apanada; Bandeja de carnes mixta especial 1; Pollo Asado Boyacense; Salchipapa colombiano. Se mantienen accesibles en el catálogo completo.

Persisten los cuatro hallazgos editoriales, sin editar registros:

| Registro | Evidencia y propuesta | Autorización |
|---|---|---|
| Nombre «Pariila Internacional Tunja» | Visible en perfil y metadatos. Confirmar «Parrilla Internacional Tunja» y corregir solo el nombre, conservando slug. | Propietario del negocio. |
| Publicación `cmd8abuph000443wfzt9txx2e` | La descripción de prueba continúa en la API pública y aparece en el feed de escritorio inspeccionado. Borrador: «Descubre nuestra cocina en imágenes», tras confirmar sus medios. | Autor/propietario. Si su UI no expone edición, intervención administrativa separada y autorizada. |
| Servicio `484de355-eaf5-4698-b491-5e982787347e` | GET público 200: «Entregas express» mantiene Lorem ipsum. Borrador: «Consulta por WhatsApp la disponibilidad y las condiciones de entrega antes de hacer un pedido». | Propietario, que debe confirmar condiciones reales. |
| Instagram `myckeo-principal` | Sigue configurado sin URL pública completa confirmada. Solicitar destino exacto; no construir uno por suposición. | Propietario. |

La procedencia de la publicación es un registro público persistido, no una fixture inyectada por esta revisión. No se considera ficticio ningún negocio por su nombre, imágenes o apariencia promocional; no se recomienda su eliminación colectiva.

## 10. SEO y límites

El HTML inicial del inicio contiene el estado de preparación y no los productos; después de hidratar y ejecutar las acciones de lectura se ve el feed. Las acciones POST de lectura del feed y las cuatro lecturas de membresía de grupo se permitieron exclusivamente tras identificar sus IDs desplegados y revisar su código SELECT; las escrituras permanecieron bloqueadas.

El perfil entrega metadatos y los 19 enlaces de producto en el HTML transmitido, incluidos fragmentos de renderizado en streaming. Responde 200 y `index, follow`, tiene canónica pública y está en el sitemap. Se comprobaron respuestas con Mozilla, Googlebot, Facebook y Twitter: no se detectó una variante de metadatos que impida compartir. La imagen OG responde 200, PNG 1536×768. Esto no acredita una previsualización real en el WhatsApp del destinatario ni una inclusión efectiva en Google.

**Propuesta SEO independiente:** `robots.txt` bloquea `/_next/`, donde viven JavaScript y CSS necesarios para renderizar. Sumado al feed del inicio dependiente de hidratación, es un riesgo real de descubrimiento y renderizado. Google documenta que [no renderiza JavaScript bloqueado](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics). Revisar primero permisos de recursos públicos y comprobar la URL en Search Console; evaluar después un segmento público SSR del descubrimiento. No se implementó aquí esa reescritura ni se alteró robots.txt.

El build local utiliza Node 20.20.0; el proyecto Vercel está configurado para Node 22.x. No se ejecutó una compilación remota nueva.

No se realizaron pruebas físicas en iOS/Android, login real de propietario, envío de WhatsApp, reservas, encuestas ni mutaciones remotas. La rama nativa de compartir se prueba con la API simulada y el fallback manual; falta la hoja de compartir del sistema operativo físico. No se afirma validar PostgreSQL/MVCC remoto mediante las fixtures visuales.

## 11. Rama, worktree y preservación

Rama: `prototype/business-profile-conversion-premium-v1-20261126`.

Worktree: `/home/nico/worktrees/myckeo-business-profile-premium-v1-20261126`.

El nuevo commit conserva `ddb475c` y todos sus ancestros. El SHA final se entrega junto al ZIP portable y su `revision.json`. El árbol final debe quedar limpio. Se retiran únicamente los servidores y PostgreSQL creados por esta revisión; los demás worktrees y servidores se comparan con el inventario inicial.

## 12. Decisión

**GO para integración** de esta candidata. El alcance técnico queda preparado para una publicación posterior por el flujo normal de release, con las limitaciones físicas y de sesión real documentadas. No es una autorización ni una ejecución de despliegue. El resultado consolidado es 84 pruebas unitarias y 35 escenarios de navegador satisfechos; build, typecheck y lint PASS. El comparador offline carga sus 66 imágenes sin solicitudes externas. Los límites efectivos se registran en `verification-summary.json`. La integración propuesta es únicamente sobre la producción `e0409fe` comprobada. No incluye la rama distinta del 27 de noviembre. La autorización de esta candidata no equivale a modificar contenido editorial ni a publicar: no se hace push, merge ni deploy desde esta tarea.
