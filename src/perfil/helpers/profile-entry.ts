export type ProfileEntryTab =
  | "Inicio"
  | "Productos"
  | "Publicaciones"
  | "Negocio"
  | "Reseñas";
/** Explicit tab wins; group/section without a tab retain commercial intent. */
export function resolveProfileEntry(
  tab?: string | null,
  group?: string | null,
  section?: string | null,
): ProfileEntryTab {
  if (tab) {
    const value = tab.toLowerCase();
    if (value === "productos" || value === "menu" || value === "catalogo")
      return "Productos";
    if (value === "publicaciones") return "Publicaciones";
    if (value === "negocio" || value === "servicios") return "Negocio";
    if (value === "reseñas" || value === "resenas") return "Reseñas";
    return "Inicio";
  }
  return group || section ? "Productos" : "Inicio";
}
