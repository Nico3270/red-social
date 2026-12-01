# Myckeo — Social presence & UI polish V1

Informe original de los tres commits, SHA `70f5f1d`. Véase [la actualización portable y de primera carga](./social-ui-polish-v1-visual-package.md) para los cambios y comprobaciones posteriores.

Estado original: **MYCKEO_SOCIAL_UI_POLISH_V1_READY_FOR_REVIEW**. Candidata local; sin merge, push ni despliegue.

## Base y aislamiento

- Base exacta: `8c99f978fff86454f47e6b93c3113e7efb8c6f8e` (`origin/main`). Confirmada con fetch al inicio y `ls-remote` durante la revisión. No había avanzado respecto a la referencia indicada.
- Rama: `prototype/social-ui-polish-v1-20261201`.
- Worktree: `/home/nico/worktrees/myckeo-social-ui-polish-v1-20261201`.
- Aplicación: `http://localhost:3228`; base PostgreSQL propia en `127.0.0.1:5542`, contenedor `myckeo-social-ui-v1-20261201`.
- No se incorporaron commits del formulario premium ni de Public smoke. No se modificaron sus archivos, procesos, caches, bases, fixtures ni configuración.
- No se modificaron esquema, migraciones, secretos, infraestructura o datos comerciales de producción. Los scripts de este frente aceptan exclusivamente su base local identificada.

## Hallazgos, causas y correcciones

| Hallazgo | Causa demostrada | Corrección / evidencia |
| --- | --- | --- |
| Un visitante recurrente podía perder las publicaciones locales mientras quedaban productos. | El historial V0 excluía dos publicaciones locales; la fuente social devolvía departamento/país, que el control geográfico retenía correctamente mientras seguía el comercio local. El reciclado esperaba a que todo el feed quedase vacío. | Si no quedan publicaciones nuevas en el ámbito, la fuente social puede recuperar vistas de ese mismo ámbito. No reinicia las otras fuentes ni adelanta publicaciones externas. `controlled-trace.json`, `seenReplay.test.ts`, sesión recurrente del comparador. |
| Recibir una tarjeta equivalía a verla. | En el sondeo anterior se montaron 13 tarjetas; ocho estaban completamente fuera de pantalla, pero las 13 entraron al historial. | Observación del DOM, documento visible, exposición suficiente y un segundo continuo. En el sondeo corregido: 20 elementos recibidos entre fuentes, 13 elegibles/montados, cuatro impresiones confirmadas. `before-source-probe.json` / `after-source-probe.json`. |
| El orden de llegada podía fijar comercio delante de las publicaciones. | Con cinco productos a 50 ms y dos publicaciones a 1200 ms, el compositor anterior conservaba los bloques comerciales previos delante de ambas publicaciones. | En los tres commits originales, la primera composición esperaba datos o error de cada fuente. La actualización separada libera contenido elegible al resolverse publicaciones, sin esperar secundarias. Plazo de 12 s por petición; sin reintentos automáticos indefinidos. Las continuaciones y reintentos conservan las tarjetas existentes. `controlled-trace.json`, `initialComposition.test.ts`. |
| La navegación cambiaba de marco entre pestañas. | El modo de escritorio y su clase de distribución solo se aplicaban a Para ti, y el carril lateral empezaba en 1440 px. | Panel estable desde 1280 px en las cinco pestañas, superficie blanca diferenciada, borde existente y acento de marca. `tab-geometry.json`. |
| Había desperdicio de espacio y rótulos redundantes. | Carril de 320 px con contenido de 260 px, repetición de ubicación y de títulos comerciales por pareja. | Carril de 208/224 px, contenedor de hasta 1560 px, publicaciones limitadas a 720 px, comercio complementario y rótulo “Para descubrir”. Una cabecera de ubicación; encabezados separados para departamento/país. |
| El perfil general del restaurante entraba directamente a Menú. | Heurística por tipo, grupos y peso del inventario. | Entrada sin intención explícita → Inicio mixto. `tab` explícito conserva prioridad; `group` o `section` sin pestaña abren Productos/Menú. Historial y selección comercial siguen usando los controladores existentes. |
| Inicio repetía accesos antes de mostrar contenido. | Distribuidor grande, contador presentado como actualidad y secciones ordenadas por cantidad. | Una publicación auténtica y hasta dos productos; reseña si existe; servicios según los datos. Ayuda para elegir desplegable. No se atribuye actualidad a un contador ni se inventan fechas o actividad. |
| Cabecera e identidad consumían altura y podían solaparse. | Fila exclusiva de entrada para propietarios, categorías altas y margen compensatorio de cabecera fija. | Entrada integrada en la fila global, categorías compactas, cabecera en el flujo, eliminación de compensaciones en perfil y producto. Portada/identidad/contacto conservados. |
| Favoritos carecía de nombre/estado en algunos consumidores. | `aria-label` y `aria-pressed` dependían de una prop opcional. | Nombre por defecto con el producto, estado siempre presente, icono decorativo, control mínimo de 44 px y estado derivado del store compartido. |

## Política de exposición e historial

1. **Recibidos:** resultados de las cuatro fuentes, incluidos los que aún retiene el control geográfico. No se marcan por descargarlos.
2. **Expuestos:** al menos el menor valor entre 50% de la altura y 240 CSS px, y 50% de la anchura; durante 1000 ms continuos. Se descuentan la cabecera y las partes fuera del viewport. Salir de pantalla u ocultar el documento cancela el temporizador.
3. **Entre visitas:** máximo 500 impresiones durante 24 horas. Es una señal para priorizar novedades. El snapshot del historial se fija para cada recorrido/selección.
4. **Recorrido actual:** los cursores y buffers geográficos, la deduplicación por tipo/ID y el plan de presentación mantienen la continuidad. Las nuevas impresiones no cambian retroactivamente sus exclusiones.
5. **Recuperación por fuente:** las publicaciones pueden recuperar vistas al empezar un ámbito sin candidatos nuevos. El comercio conserva prioridad para novedades en los tres ámbitos y se recupera únicamente si su recorrido inicial completo no encuentra ninguna. Nunca se reinicia una continuación ya empezada ni se borra el historial de otra fuente. El cursor conserva los ámbitos recuperados.
6. **Migración V0 → V1:** conserva ciudad, departamento, coordenadas, preferencias y secciones. Retiene los IDs antiguos acotados como `legacySeenIds`, sin convertir descargas de antigüedad desconocida en impresiones recientes. No borra carrito, favoritos ni otros stores.
7. **Composición:** datos vacíos, pendientes y error son distintos. Se muestra carga dentro del marco de navegación. La actualización portable sustituye la espera a todas las fuentes por la resolución social más contenido elegible; ver su informe. Un error conserva la oferta disponible y permite reintentar. Una respuesta vencida no puede alterar después la promesa ya resuelta. Tras la primera composición, el plan añade contenido conservando las tarjetas previas; se retiró la clave variable que remontaba Masonry y el relayout que ocultaba su DOM.

La simulación de productos rápidos/publicaciones lentas ejecuta las funciones originales y candidatas con un orden controlado. El sondeo de transporte real local observó acciones serializadas por Next: publicaciones → productos → servicios → negocios. Se documentan por separado; no se presenta la simulación como un orden de red observado en producción.

## Producto y recorridos

- Para ti abre con dimensión social si hay publicaciones elegibles; conserva el descubrimiento comercial y la progresión ciudad → departamento → país.
- El comercio puede ocupar mejor las anchuras grandes mientras el texto y la imagen social mantienen límites de lectura.
- Menú/catálogo y WhatsApp conservan el mayor peso. Seguir, Evalúanos y Cómo llegar usan controles secundarios reconocibles. Reservar conserva su condición y destino existentes.
- “Tengo un negocio” conserva el mismo resolvedor para visitante, cuenta incompleta, cuenta sin negocio y propietario. El registro personal mantiene su acceso propio.
- Inicio no sustituye las URLs que expresan una intención comercial. Grupos, subgrupos, secciones, filtros y selección siguen a cargo de los componentes existentes.
- El negocio sin publicaciones muestra una alternativa explícita. El negocio sin oferta mantiene un estado vacío. El profesional puede entrar en sus servicios sin necesitar productos.
- Se respeta movimiento reducido mediante la configuración pública de Framer Motion y las reglas CSS existentes.

## Comparación visual y medidas

Comparador: [http://localhost:3229/compare.html](http://localhost:3229/compare.html), también guardado en `/home/nico/myckeo-evidence/social-ui-polish-v1-20261201/compare.html`. Perfil sintético de revisión: [http://localhost:3228/perfil/social-ui-0](http://localhost:3228/perfil/social-ui-0).

Mismos datos sintéticos, viewport CSS, escala visual 1, DPR 1 y contexto sin sesión personal. Capturas de 1000 px de alto. Anchos de comparación: 320, 390, 430, 1280, 1440 y 1920; además 1279/1280 y 1439/1440. La matriz adicional amplía los límites descritos en la validación. La comparación recurrente V0 tiene dos publicaciones locales en el historial; existe una captura adicional con impresiones V1 confirmadas.

| Vista / viewport | Cabecera anterior → candidata | Navegación candidata | Espacio y lectura |
| --- | --- | --- | --- |
| Portada 1280 | 133 → 73 px | x=24, 208 px | Contenido x=256, ancho 1000; comercial lateral de 280 px. |
| Portada 1440 | 73 → 73 px | x=24, 224 px | Contenido x=272, ancho 1144; lateral de 304 px; publicación máx. 720 px. |
| Portada 1920 | 73 → 73 px | x=204, 224 px | Contenedor 1560, margen exterior 180 y padding 24; contenido x=452, ancho 1264; lateral 320 px. |
| Perfil 1280/1440/1920 | 233 → 133 px | Pestañas propias | Perfil máx. 1440 px, padding lateral 24; portada 164 px frente a 220. En 1920: margen exterior 240 frente a 300. |
| Perfil: borde superior | Antes y=204 con cabecera de 233 | Ahora y=145 con cabecera de 133 | Elimina el solapamiento anterior de 29 px; separación actual de 12 px. |
| Móvil 320/390/430 | Conserva cabecera móvil y navegación inferior | Carril horizontal accesible | Sin desbordamiento horizontal en portada, perfil ni Inicio explícito. |

`before/measurements.json`, `after/measurements.json` y `comparison-data.json` contienen las medidas obtenidas del DOM, no deducidas de imágenes. El carril de las cinco pestañas en 1440 se midió con idénticos x=24, y=97, ancho=224 y cabecera=73.

## Datos, inventario y contenido editorial

- Lectura pública anónima del restaurante de referencia: 19 productos, cuatro grupos y seis productos fuera de ellos. La vista mantiene todo el inventario montado: se contrastaron los enlaces destacados con contexto de grupo (unión de 13 IDs), no el número total de tarjetas al seleccionar cada grupo. `public-groups.json` conserva los enlaces observados. Canonical general y robots `index, follow` observados. No se utilizaron cookies ni datos de una sesión personal.
- Fixture local declaradamente sintética: 19 productos, cuatro grupos, seis productos fuera de grupos y un producto con dos variantes. Ese inventario permanece igual. Son cifras del fixture de revisión, no constantes de aplicación.
- Las publicaciones, imágenes de muestra, nombres y fechas de las fixtures están identificados como prueba; no se presentan como actividad real del restaurante.
- [Incidencias editoriales separadas](./social-ui-polish-v1-20261201-editorial.md): “Pariila”, Lorem ipsum, contenidos de prueba y enlaces editoriales pendientes son incidencias de contenido separadas. Este frente no los corrige en producción. No se hizo una auditoría editorial exhaustiva de todos los negocios.

## Verificación y límites

Validación final: **171 pruebas focalizadas, 14 suites y 22 casos de navegador aprobados**. `pnpm typecheck`, `pnpm lint` y `pnpm build` finalizaron con código 0. La advertencia ESLint de `_body` en `ActivationBootstrap.test.tsx` ya existía. El build local informa de credenciales Upstash ausentes: no se configuraron integraciones externas reales para estas fixtures.

La matriz adicional verifica 14 anchuras (320, 390, 430, 639, 640, 768, 769, 1023, 1024, 1279, 1280, 1439, 1440, 1920), dos rutas y 28 combinaciones sin desbordamiento. `layout-verification.json` incluye anchuras reales de columnas, tarjetas y cabeceras; hay capturas de los límites 639/640, 768/769 y 1023/1024. Las publicaciones miden 700 px en 1280 y 720 px en 1440/1920, mientras el carril principal comercial puede medir 700/816/920 px.

Comandos ejecutados: `pnpm typecheck`, `pnpm lint`, `pnpm build`; Jest con `--runTestsByPath --runInBand --coverage=false` para las 14 suites identificadas en `final-focused-tests.log`; y `node scripts/social-ui/verify*.cjs` para los recorridos de navegador. Los logs, JSON, PNG y el comparador están en `/home/nico/myckeo-evidence/social-ui-polish-v1-20261201/`.

- Pruebas focalizadas de historial, composición, cursores y entrada de perfil: 68 aprobadas.
- Pruebas del render público de perfil, HTTP y SEO: 31 aprobadas.
- Regresiones adicionales: 85 aprobadas y una aserción heredada fallida en `getInfoPerfilSlugNegocio.test.ts`. Espera dos coincidencias de `getInfoPerfilBySlugNegocio(slug)`; el archivo de la base exacta ya contiene una. La prueba y el cargador no se han cambiado.
- Diez casos de navegador del harness principal aprobados: recibidos/expuestos, recurrencia, cinco pestañas, Inicio, favoritos tras recarga, inventario/enlaces/historial, variantes/WhatsApp, foco de diálogo, fuente vacía y fuente con error.
- Doce casos adicionales: diálogo abierto durante continuación sin desmontaje ni cambio de carril; cambio de ciudad; inventario completo/unión de grupos/seis sin grupo; precio de variante y persistencia del carrito local; detalle de producto y favoritos; matriz de distribución; cinco pestañas/nombre largo; negocio vacío y profesional con un servicio; destinos de entrada y foco; comercio completamente visto; sección válida; subgrupo e historial nativo.
- El harness de layout espera contenido real, y el historial espera que la URL de destino se haya confirmado antes de volver atrás. Se observaron esperas de `networkidle` por precargas en una corrida intermedia; no se tomó esa quietud como sustituto de comprobar interfaz, controles o datos. La configuración y las seis incidencias del frente de CI se conservan.
- El plazo de 12 s acota la espera del cliente. No cancela una lectura que el transporte de Server Actions ya haya enviado al servidor. Una respuesta posterior al vencimiento no recompone las tarjetas existentes.
- Autenticación y permisos se contrastan mediante las regresiones del resolvedor existente. No se enviaron mensajes, registros, pedidos, reseñas ni reservas reales. WhatsApp, mapa y reservas se verifican como controles/destinos, sin contactar terceros.
- No se ejecutó ni modificó la suite Public smoke del otro frente. Sus seis fallos no se han alterado desde aquí.

## Revisión e integración posterior

Revisar especialmente los supuestos de inicio predeterminado, guía comercial desplegable y etiquetas de favoritos en `restaurant-premium.spec.ts`, `business-guide.spec.ts`, `traditional-profile.spec.ts` y `product-detail.spec.ts` cuando termine CI. Una expectativa de que el perfil sin parámetros abra Menú cambia intencionalmente en esta candidata. Se conservan los enlaces directos a Menú.

No hay solapamiento intencional con workflows, aislamiento, bootstrap, configuración ni generación de fixtures de CI. Los scripts de revisión están exclusivamente en `scripts/social-ui/`.

Para iniciar la candidata en esta máquina, con su contenedor y `.env.local` ya preparados:

```bash
cd /home/nico/worktrees/myckeo-social-ui-polish-v1-20261201
pnpm exec next start -p 3228
```

Los commits están separados por política/composición, navegación/distribución y perfil/acciones/accesibilidad. El [manifiesto local de entrega](http://localhost:3229/delivery.json) registra sus SHA y todos los archivos modificados. El SHA remoto de main seguía siendo la base exacta al cerrar la comprobación; no se absorbieron cambios ajenos.
