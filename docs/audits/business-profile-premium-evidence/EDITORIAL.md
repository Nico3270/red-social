# Revisión editorial individual — no aplicada

Lecturas públicas del 26/11/2026. No se ha borrado, archivado, ocultado ni editado ningún registro. Estos hallazgos no clasifican al negocio como ficticio ni afectan su visibilidad.

## Publicación cmd8abuph000443wfzt9txx2e

**Confirmada en la respuesta pública del perfil** y conservada en la fixture de publicaciones iniciales. Descripción: «Vamos a probar un carrusel con imagenes y videos».

- Clasificación: texto de prueba y ortografía; no error de presentación.
- Propuesta de borrador, pendiente del autor: **«Descubre nuestra cocina en imágenes.»**
- Antes de aplicarlo: confirmar que las imágenes y videos representan contenido que el negocio quiere promocionar. Conservar autor, fecha, medios y relaciones; no fabricar actividad ni valoraciones.
- Capacidad existente: Form_Carrusel_Imagenes admite publicacionId y createUpdateCarruselImagenes actualiza descripción/visibilidad/multimedia verificando que la publicación pertenece al usuario autenticado.
- Límite comprobado: /dashboard/crear-publicacion inicializa publicacionId como undefined. No se encontró una entrada pública de edición enlazada desde el perfil para este registro. La existencia del componente/acción no acredita que el propietario disponga actualmente de ese acceso en la UI. Si no está expuesto en su cuenta, preparar una intervención administrativa **separada, autorizada y con revisión del registro**, sin inventar una ruta ni ejecutar una mutación desde esta tarea.

Referencias de código: src/publicaciones/componentes/Form_Carrusel_Imagenes.tsx, src/publicaciones/actions/createUpdateCarruselImagenes.ts y src/app/dashboard/crear-publicacion/page.tsx. Fuente: [snapshot público](data/restaurant.json).

## Servicio 484de355-eaf5-4698-b491-5e982787347e

**Confirmado por GET público 200** en /api/getServiciosBySlug?slug=parrilla-internacional-tunja-tunja-r3jq. Título: Entregas express; slug: entregas-express-RlRKORGXN. Su descripción mantiene párrafos Lorem ipsum.

- Clasificación: descripción de relleno; la disponibilidad, cobertura, tiempos y tarifa requieren confirmación del propietario.
- Propuesta de borrador: **«Consulta por WhatsApp la disponibilidad y las condiciones de entrega antes de hacer un pedido.»**
- El borrador evita prometer entrega inmediata, zonas, horarios o precios no confirmados. No se cambia el precio ni el estado disponible del registro.
- Flujo existente: /dashboard/servicios → Editar → modal de edición → createUpdateServicio. La lista vuelve a consultar sus servicios después de guardar. No se ejecutó ese flujo autenticado ni se usó la opción Eliminar.
- Corrección sugerida: el propietario revisa y reemplaza únicamente los párrafos del servicio identificado, valida sus condiciones y previsualiza su perfil. No ocultar el negocio o sus otras ofertas de forma colectiva.

Fuente: [respuesta pública congelada](data/services.json). Referencias: src/servicios/componentes/ListaServiciosNegocio.tsx y src/servicios/actions/createUpdateServicio.ts.

## Nombre público del negocio

Dato observado: **Pariila Internacional Tunja**. El nombre esperado indicado en el encargo y la grafía del logo son **Parrilla Internacional Tunja**. El slug existente ya utiliza parrilla-internacional-tunja-tunja-r3jq.

- Clasificación: probable error ortográfico que debe confirmar el propietario; no problema de tipografía.
- Propuesta: confirmar el nombre comercial exacto y, si procede, corregir **solo el nombre visible** desde /dashboard/editar-perfil.
- Conservar slug, URL canónica, enlaces profundos, referencias de productos y publicaciones. Revisar después el título/OG generado por los datos; no inventar una denominación legal.
- El prototipo muestra el dato original, sin alias ni corrección silenciosa.

Fuente: [perfil leído](https://myckeo.com/perfil/parrilla-internacional-tunja-tunja-r3jq) y [snapshot](data/restaurant.json).

## Información adicional que debe confirmar el propietario

- Instagram contiene myckeo-principal, sin URL pública completa. No es evidencia de una cuenta válida. La propuesta conserva el texto en Información y contacto como «Enlace por confirmar» y evita fabricar un dominio o un username.
- Facebook, TikTok y YouTube mantienen los destinos configurados. Que un enlace parezca personal no demuestra que sea incorrecto ni que el negocio sea ficticio: confirmar su relación comercial antes de modificarlo.
- Dirección, teléfono y mapa se presentan como datos proporcionados por el negocio. No se verificaron mediante llamada o visita física.

## Orden de corrección sugerido

1. Confirmar nombre y URL de Instagram con el propietario.
2. Validar condiciones reales de Entregas express y sustituir su texto de relleno.
3. Confirmar el carrusel y encargar su edición al autor con el mecanismo disponible.
4. Revisar públicamente el perfil y su vista previa tras cada corrección autorizada, conservando los enlaces.

La aceptación del diseño no autoriza estas mutaciones. No se han aplicado cambios editoriales en la base de datos ni se han alterado snapshots para disimularlos.
