import { readFileSync } from "node:fs";
import { join } from "node:path";

// Scoped REP evaluator for this file's single '*' group. Longest path wins;
// Allow wins a tie. Query strings remain part of the matched URL.
const text = readFileSync(join(process.cwd(), "public/robots.txt"), "utf8");
const directives = text
  .split(/\r?\n/)
  .map((line) => line.split("#")[0].trim())
  .filter(Boolean);
function allowed(path: string): boolean {
  const rules = directives
    .flatMap((line) => {
      const match = /^(allow|disallow):\s*(\S+)/i.exec(line);
      if (!match) return [];
      const pattern = match[2];
      const expression = pattern
        .split("*")
        .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
        .join(".*")
        .replace(/\\\$$/, "$");
      return new RegExp("^" + expression).test(path)
        ? [
            {
              allow: match[1].toLowerCase() === "allow",
              length: Buffer.byteLength(pattern),
            },
          ]
        : [];
    })
    .sort((a, b) => b.length - a.length || Number(b.allow) - Number(a.allow));
  return rules[0]?.allow ?? true;
}

describe("public robots: public rendering resources with private namespaces closed", () => {
  it("has one wildcard group and the canonical sitemap", () => {
    expect(directives.filter((line) => /^user-agent:/i.test(line))).toEqual([
      "User-agent: *",
    ]);
    expect(directives.filter((line) => /^sitemap:/i.test(line))).toEqual([
      "Sitemap: https://myckeo.com/sitemap.xml",
    ]);
  });
  it.each([
    "/",
    "/perfil/negocio",
    "/producto/producto",
    "/category/comida",
    "/producto/producto?from=profile-products&group=bebidas",
    "/perfil/negocio?tab=rese%C3%B1as",
    "/perfil/negocio?group=bebidas&section=jugos",
    "/imgs/placeholder-negocio-2.png",
    "/_next/static/chunks/app/page-123.js",
    "/_next/static/css/style.css",
    "/_next/static/chunks/page.js?v=123",
    "/_next/image?url=%2Fimgs%2Ffoto.png&w=640&q=80",
    "/_next/image?url=https%3A%2F%2Fres.cloudinary.com%2Fpublic.png&w=640&q=80",
  ])("allows %s", (path) => expect(allowed(path)).toBe(true));
  it.each([
    "/api",
    "/api/auth/session",
    "/api/orders?private=1",
    "/api/private.json",
    "/admin",
    "/admin/usuarios",
    "/admin?private=1",
    "/dashboard",
    "/dashboard/productos",
    "/auth",
    "/auth/login",
    "/config",
    "/config/completePerfil?negocio=1",
    "/myckeoAdmin",
    "/myckeoAdmin/incorporacion",
    "/_next/internal/secret",
    "/_next/data/build/page.json",
    "/archivo.json",
    "/otra-ruta?tracking=1",
  ])("blocks %s", (path) => expect(allowed(path)).toBe(false));
  it("documents specificity rather than order or an indexing/access-control guarantee", () => {
    expect(text).toContain("no sustituyen la autorización");
    expect(text).toContain("el orden no determina la precedencia");
    expect(text).not.toContain("sobrescribe lo anterior si coincide");
  });
});
