import { resolveProfileEntry } from "./profile-entry";
test.each([
  [undefined, undefined, undefined, "Inicio"],
  ["inicio", undefined, undefined, "Inicio"],
  [undefined, "platos", undefined, "Productos"],
  [undefined, undefined, "carnes", "Productos"],
  ["publicaciones", "platos", undefined, "Publicaciones"],
  ["productos", "platos", "carnes", "Productos"],
  ["resenas", undefined, undefined, "Reseñas"],
])("entry %s / %s / %s → %s", (tab, group, section, expected) => {
  expect(resolveProfileEntry(tab, group, section)).toBe(expected);
});
