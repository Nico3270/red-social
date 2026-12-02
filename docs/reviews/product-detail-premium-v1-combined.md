# Product Detail Premium V1 — candidata combinada

Estado: **MYCKEO_PRODUCT_DETAIL_PREMIUM_V1_COMBINED_READY_FOR_REVIEW**. Entrega local para revisión. Sin integrar main, push ni despliegue.

## Referencias y conservación

Base publicada elegida y confirmada con ls-remote al comenzar: **499c0d15c2e05c407075f38d78e4b88b766edef3**, árbol **ec74db4fd4d22ff4720252bfdc239419e890fec3**. Rama nueva: `review/product-detail-premium-v1-combined`. Worktree: `/home/nico/worktrees/myckeo-product-detail-premium-v1-combined`.

Se incorpora íntegra la candidata original **2e0148872c8aafd3c5cb3559d917ffd17bf51f9e**, basada en **00922e3b1ef197ebe314dc49a39a0fa7e6420de8**. El ancestro común comprobado era 00922e3. El merge **767525b3d4d3eaf05d17a465b76088b7ed3e08a8** tiene exactamente main publicado como primer padre y la original como segundo. Se resolvió un único conflicto en el contenedor de page.tsx; se conserva el contenedor premium y se elimina la compensación de cabecera antigua. No hubo rebase ni reescritura de commits originales.

Se conservan los commits originales 5ee988a (galería), 45e9236 (ficha/contexto) y 2e01488 (aceptación). Correcciones nuevas: **2de099e5a0572d00fae95290f24530e64abbe48b** (contrato de reseñas) y **6a71a5631f6188564eb9e87cd23c5e01a1a77663** (texto de variantes/fila comercial). El commit final de evidencia, SHA final combinado, árbol y archivos exactos constan en [delivery.json](../../artifacts/product-detail-premium-v1-combined/delivery.json); evita la autorreferencia de incluir el SHA de un documento dentro de su propio commit.

La original sigue limpia en su rama y worktree. Su ZIP conserva su SHA-256 y se verifica al empaquetar. Su preview no estaba escuchando al inicio: se reabrió con su build existente en 3232, sin modificar fuentes, fixtures ni evidencia. Los demás worktrees/servidores y contenedores permanecen conservados, incluido el formulario premium. Main local y origin/main no se adelantaron.

## Resolución compartida y cambios

| Punto | Resolución en la combinación |
| --- | --- |
| Cabecera/marco | TopMenu, layout, categorías y perfil publicados se conservan sin delta de fuente frente a main. Se retiran los 209 px y no se añade otro spacer. |
| AddFavorites | Se conserva íntegro el archivo de main: estado derivado del store, nombre por defecto, aria-pressed, persistencia y sin z-index global. El consumidor premium mantiene su etiqueta explícita y target de 44 px. |
| ProductCard | Archivo de main sin cambios, con isolate y sus portales. La cuadrícula local de recomendaciones limita ancho y aísla tarjetas; los diálogos siguen fuera de ellas. |
| Diálogos | Galería/reseña mantienen Headless UI, foco y Escape. Opciones conserva useDialogFocus; panel con max-height/scroll y slot opcional de consulta. Los sondeos comprueban overlay en el punto de cabecera, foco, Escape y compra desde recomendación. |
| Comercio | useQuickAddSelection, stores, utilidades de teléfono/precio y validadores permanecen sin cambios. Sin nueva lógica de stock, cantidad, precio o selección. |
| Navegación | Perfil de main, entrada Inicio, grupos, secciones, buildProfileUrl y specs vigentes se conservan. Se vuelven a verificar retorno contextual e historial. |
| Fila comercial | Precio y grupo WhatsApp/Agregar usan el ancho real. Si no caben, las dos acciones bajan juntas; no se rompe el importe. Sin container/transform que cree un contexto para el diálogo fijo. |

En escritorio, la cabecera de producto/perfil mide **133 px**, y la portada **73 px**; en móvil, 64 px más el carril/espacio existente cuando corresponde. En producto, página Y=133 y galería/título alineados en **Y=215** para 769/1440/1920. La compensación antigua llevaba las columnas a Y=335. En 1440, contenido X=84; en 1920, X=324. El botón inicial pasa de Y=733 en main a **377,77** en combinado a 1440; a 390 pasa de 1489 a **745,77**, con las mismas fotos/texto/datos de cada par.

Se conserva la dirección aprobada: galería manual ampliable y contain; vendedor enlazado; compra antes del texto; descripción/especificaciones nativas desplegables; reseñas del producto separadas del negocio y vista previa pública secundaria. No se añade otra barra fija de compra.

## Contrato de reseñas corregido

La única carga inicial bajo Suspense llama ahora **getMejoresResenasProducto(slug, PRODUCT_REVIEW_LIMIT)**, con el mismo límite **10** que las interacciones. El filtro inicial compartido es mejores: solo reseñas públicas con calificación, orden calificación descendente y fecha descendente, como la consulta existente. No se modifican las acciones ni las consultas de backend.

La cabecera anuncia “Hasta 10 reseñas con calificación, de mayor a menor”; peores anuncia menor a mayor. Los controles permanecen visibles en carga, error y vacío y exponen aria-pressed. Pulsar el filtro ya activo es idempotente y no dispara otra petición. El botón Reintentar hace una petición explícita del filtro actual. Se conserva la generación de requestId y el invalidado al desmontar: una respuesta vieja no cambia datos, error ni loading de la selección más reciente.

El vacío dice **“No hay reseñas con calificación para este filtro.”**; no afirma que el producto carezca de reseñas. La prueba comprueba una reseña antigua de 5, una reciente de 1 y una sin calificación: inicial [5 antigua, 1 reciente], peores [1 reciente, 5 antigua], sin calificación excluida. La primera presentación y pulsación activa generan **cero Server Actions cliente**. Otro producto contiene una reseña existente sin calificación y muestra el vacío elegible, sin confundirlo con error. La prueba de respuesta tardía retiene una respuesta real de peores, selecciona mejores y comprueba por MutationObserver que no se aplica un orden viejo bajo la etiqueta nueva.

El contador de variantes dice **“X opciones”**. Cuando el hook informa agotamiento total, muestra **“Todas las opciones están sin stock”**, retira la invitación a elegir y conserva compra deshabilitada. El modal también titula “Opciones”. Se usan exclusivamente los booleanos/cálculos existentes.

## Entorno, datos y alcance

PostgreSQL 16 propio en **127.0.0.1:5545**, contenedor `myckeo-product-detail-combined-20261201`, base `myckeo_product_combined`, tmpfs y marcador de propiedad. El runner usa lista permitida y fija conexión/credenciales ficticias; nunca lee .env comercial. Las fotos se copiaron del cache público de la original a la carpeta runtime de este worktree. No se copiaron secretos ni se cambiaron schema.prisma, migraciones o datos comerciales.

La base visual tiene un usuario, 11 productos y seis publicaciones sintéticas. Ubicación de ensayo Tunja/Boyacá para ejercitar el feed geográfico real. Las fotos y descripción de ZenShorts siguen siendo el snapshot público anterior; el vendedor, contacto reservado, inventario, variantes, reseñas y publicación local se identifican como ensayo. No es actividad comercial de NovaThread. El digest de datos y conteos antes/después es **d28708cd1c25ad6182f7667dade6fc6f4d5be025b72042a486ef8bc1049b51b3**, sin cambios: cero pedidos, follows y reservas; tampoco se añadieron reseñas. La sesión del diálogo es solo del usuario sintético y no se envía el formulario.

El Public smoke utiliza otra base efímera propia y puerto 3237, con la infraestructura y specs de main sin cambios. Se ejecuta en `/tmp/myckeo-product-combined-smoke` para no sobrescribir .next o fixtures de la preview. El paquete compara por SHA-256 las fuentes de aplicación finales contra esa copia aceptada. Su puerto quedó cerrado y el contenedor fue eliminado por el runner.

## Evidencia nueva y reutilizada

| Ejecución | Resultado y procedencia |
| --- | --- |
| Build final y next start | Nuevos, salida 0. Referencia main construida aparte sobre los mismos datos. |
| Tipos y lint finales | Nuevos, salida 0; tipos después del build para evitar la carrera con .next/types. |
| Jest focal | **39/39**, tres suites; nueva ejecución. Incluye cuatro casos nuevos del wiring/error/vacío de reseñas más las suites previas de metadata, teléfono y contexto social. Cobertura agregada desactivada solo para esta selección, sin cambiar configuración/umbrales. |
| Recorridos funcionales | **19/19**, nueva ejecución definitiva sobre la combinación final; no se suman las corridas diagnósticas previas. |
| Correcciones y alturas cortas | **9/9**, nuevas: cuatro contratos de reseñas, texto de variantes y dos comprobaciones por viewport corto. |
| Recomendaciones | Nuevos sondeos en **390/1440**: foco, Escape, overlay y variante a 31000 persistida en carrito. |
| Public smoke final | **14/14, retries=0**, nuevos; cero skipped/flaky. Mantiene todas las assertions comerciales y los specs de main. La pasada anterior antes del último ajuste CSS también dio 14/14 y queda como diagnóstico, sin duplicar el inventario. |
| Producto | Nuevas capturas de inicio/scroll a **320, 390, 768, 769, 1440, 1920 × 1000 CSS px**, DPR 1 y escala 1; sin desbordamiento. |
| Portada/perfil/catálogo | Nuevos pares main/combinado a **390/1440**, inicio/scroll. Geometría de cabecera y título idéntica; rectángulo del perfil idéntico; contenido inicial de portada idéntico. |
| Comparador | **48 capturas comparables**, 24 registros de fase/ruta/viewport, más recomendaciones completas, galería, diálogo y alturas cortas. Se valida offline por file:// tras extraer el ZIP. |
| Histórica reutilizada | Dos imágenes V1 sobre 00922e3 y su manifest, rotuladas como archivo histórico con otras fixtures de ubicación/cabecera. No forman parte de la comparación equivalente ni se cuentan como nueva ejecución. Los informes históricos Social UI se usan como contexto; no se atribuyen aquí sus suites completas. |

Los 19 recorridos cubren simple, varias/única/agotadas, precio efectivo, WhatsApp, cantidad/límite/persistencia, favorito, galería manual/teclado/swipe/foco, imagen única/ausente/fallida, desplegables, reseñas/error/reintento, vista previa social, gate anónimo de seguir, diálogo autenticado sin envío, compartir/manual/cancelación y regreso a catálogo/grupo/sección con atrás/adelante. Las nueve comprobaciones nuevas se enumeran en corrections.json.

En **390×844 y 320×568** se comprueba el acceso mediante scroll y hit-test a compra/consulta, controles de galería, descripción/especificaciones, copia manual, opciones, cantidad y confirmación. Los diálogos se desplazan internamente y aparecen sobre la navegación inferior. Cantidad 99 se limita a 4; cantidad 2 de variante M conserva precio 31000/total 62000. No se exige mostrar todo a la vez. El caso de importe 123456789 cabe exactamente a 390 (128 + 222 + 8 = 358 px); se mantiene en una fila. A 320 las acciones bajan juntas y el importe permanece legible.

## Diagnósticos y límites reales

El primer arranque del contenedor encontró el servidor temporal de inicialización por socket antes del reinicio final. El runner nuevo espera TCP y verifica readiness antes del comentario; se corrigió solo el entorno desechable propio. El primer harness de precio suponía erróneamente que el importe debía partirse a 390; se corrigió según la medición, conservando los controles completos y comprobando el wrap a 320. El capturador esperaba iconos lazy fuera del recorte de un panel con scroll; ahora usa IntersectionObserver para esperar imágenes realmente intersectadas. Otro selector no reconocía la acción publicada “agotado”/“Ver opciones”; se incluyeron esas variantes, manteniendo la aserción de visibilidad. Ninguno se resolvió alterando datos comerciales o expectativas del smoke.

Advertencia heredada de lint `_body` sin usar en ActivationBootstrap.test.tsx, presente también en la base. Avisos de Upstash ausente en ambos builds aislados; no se cargan integraciones reales para silenciarlos. ProductCard se conserva de main: la tarjeta de variantes totalmente agotadas mantiene su badge histórico “Variantes”, con compra deshabilitada y nombre accesible agotado. El aviso explícito solicitado se corrige en la ficha; la captura inferior conserva la tarjeta real para revisión. No se amplió este trabajo a rediseñar esas tarjetas compartidas.

No se certifica hardware físico ni el teclado virtual del sistema operativo; son viewports/input emulado de Chromium. Tampoco se ejecutó la suite unitaria completa de todos los dominios: la aceptación solicitada usa las focales y Public smoke completo. La editorial existente (materiales, sostenibilidad y personalización vía app) se conserva sin validación comercial y sigue separada en [el listado original](./product-detail-premium-v1-20261201-editorial.md).

## Artefactos y preview

[Comparador](../../artifacts/product-detail-premium-v1-combined/index.html) · [ZIP portable](../../artifacts/product-detail-premium-v1-combined/myckeo-product-detail-premium-v1-combined.zip) · [Delta frente a main](../../artifacts/product-detail-premium-v1-combined/candidate-vs-main.patch). El delta frente a la original incluye Social UI y las correcciones de combinación; está separado para evitar confundir las dos bases.

Preview combinada: **http://127.0.0.1:3236/producto/zenshorts-review-local**. Main comparativo: **http://127.0.0.1:3235/producto/zenshorts-review-local**. Original conservada: **http://127.0.0.1:3232/producto/zenshorts-review-local**.

Desde el nuevo worktree, reiniciar con:

```bash
node scripts/product-detail-combined/environment.mjs start
```

PID propios de entrega: combinada **232754** y main comparativo **226882**. Confirmar con ss -ltnp y detener únicamente esos procesos con `kill -TERM 232754` / `kill -TERM 226882`. La original reabierta usa **223588**: no detenerla como parte del cierre de la combinación. Para descartar solo la base combinada, después de detener sus dos previews: `node scripts/product-detail-combined/database.mjs stop` verifica la etiqueta antes de eliminar sus datos tmpfs. Instrucciones completas en [README](../../scripts/product-detail-combined/README.md).

Pendiente únicamente revisión visual de esta candidata y una decisión posterior de integración/publicación. No hay un bloqueo local de implementación o aceptación.
