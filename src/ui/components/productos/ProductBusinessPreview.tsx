import { getPublicacionesNegocio } from "@/publicaciones/actions/getPublicaciones";
import styles from "./productDetail.module.css";

/** Secondary server-rendered preview. Same public reader as the profile; never blocks purchase. */
export async function ProductBusinessPreview({ slug }: { slug: string }) {
  try {
    const result = await getPublicacionesNegocio({
      slug,
      take: 3,
      userId: null,
    });
    if (!result.ok)
      return (
        <p data-business-preview="error">
          No pudimos cargar la vista previa. Puedes abrir las publicaciones en
          el perfil.
        </p>
      );
    const post = result.publicaciones.find(
      (item) => item.tipo !== "TESTIMONIO",
    );
    if (!post)
      return (
        <p data-business-preview="empty">
          No hay una publicación para previsualizar aquí. Consulta el perfil
          para explorar su contenido.
        </p>
      );
    const description = post.descripcion?.trim() || "";
    const excerpt =
      description.length > 240
        ? `${description.slice(0, 240).replace(/\s+\S*$/, "")}…`
        : description;
    return (
      <article
        className={styles.socialPreview}
        data-business-preview="post"
        aria-label="Vista previa de publicación pública"
      >
        <span>
          Publicación pública ·{" "}
          <time dateTime={post.createdAt}>
            {new Date(post.createdAt).toLocaleDateString("es-CO", {
              timeZone: "America/Bogota",
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </time>
        </span>
        {post.titulo && <h3>{post.titulo}</h3>}
        {excerpt && <p>{excerpt}</p>}
        {!post.titulo && !excerpt && post.multimedia.length > 0 && (
          <p>Publicación con contenido multimedia. Ábrela en el perfil.</p>
        )}
      </article>
    );
  } catch {
    return (
      <p data-business-preview="error">
        No pudimos cargar la vista previa. Puedes abrir las publicaciones en el
        perfil.
      </p>
    );
  }
}
