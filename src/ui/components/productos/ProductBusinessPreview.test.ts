import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { renderToStaticMarkup } from "react-dom/server";
import * as jsxRuntime from "react/jsx-runtime";
import type { ReactElement } from "react";

const reader = jest.fn();
const compiled = ts.transpileModule(
  readFileSync(
    join(
      process.cwd(),
      "src/ui/components/productos/ProductBusinessPreview.tsx",
    ),
    "utf8",
  ),
  {
    compilerOptions: {
      esModuleInterop: true,
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  },
).outputText;
const moduleUnderTest: { exports: Record<string, unknown> } = { exports: {} };
runInNewContext(compiled, {
  exports: moduleUnderTest.exports,
  module: moduleUnderTest,
  require: (name: string) => {
    if (name === "react/jsx-runtime") return jsxRuntime;
    if (name === "@/publicaciones/actions/getPublicaciones")
      return { getPublicacionesNegocio: reader };
    if (name === "./productDetail.module.css")
      return { __esModule: true, default: { socialPreview: "preview" } };
    throw new Error("Unexpected dependency " + name);
  },
});
const preview = moduleUnderTest.exports.ProductBusinessPreview as (props: {
  slug: string;
}) => Promise<ReactElement>;
const render = async () =>
  renderToStaticMarkup(await preview({ slug: "negocio-de-ensayo" }));
const post = {
  id: "public-post",
  tipo: "CARRUSEL_IMAGENES",
  titulo: "Texto público original",
  descripcion: "Contenido auténtico de la publicación.",
  createdAt: "2026-12-01T12:00:00Z",
  multimedia: [],
};
beforeEach(() => reader.mockReset());
it("uses the bounded anonymous profile reader and excludes product testimonials", async () => {
  reader.mockResolvedValue({
    ok: true,
    publicaciones: [
      {
        ...post,
        id: "review",
        tipo: "TESTIMONIO",
        descripcion: "Reseña de producto que no pertenece a este bloque",
      },
      post,
    ],
  });
  const html = await render();
  expect(reader).toHaveBeenCalledWith({
    slug: "negocio-de-ensayo",
    take: 3,
    userId: null,
  });
  expect(html).toContain("Texto público original");
  expect(html).toContain(post.descripcion);
  expect(html).not.toContain(
    "Reseña de producto que no pertenece a este bloque",
  );
  expect(html).toContain('data-business-preview="post"');
  expect(html).toContain('dateTime="2026-12-01T12:00:00Z"');
});
it("does not claim the business has no posts when the bounded sample contains only testimonials", async () => {
  reader.mockResolvedValue({
    ok: true,
    publicaciones: [{ ...post, tipo: "TESTIMONIO" }],
  });
  const html = await render();
  expect(html).toContain('data-business-preview="empty"');
  expect(html).toContain("previsualizar aquí");
  expect(html).not.toContain("no tiene publicaciones");
});
it.each([false, true])(
  "distinguishes public reader failure from empty content (throw=%s)",
  async (throws) => {
    if (throws) reader.mockRejectedValue(new Error("fixture failure"));
    else reader.mockResolvedValue({ ok: false, publicaciones: [] });
    const html = await render();
    expect(html).toContain('data-business-preview="error"');
    expect(html).toContain("No pudimos cargar");
    expect(html).not.toContain('data-business-preview="empty"');
  },
);
it("keeps public absence honest and adds no activity counters", async () => {
  reader.mockResolvedValue({ ok: true, publicaciones: [] });
  const html = await render();
  expect(html).toContain('data-business-preview="empty"');
  expect(html).not.toMatch(/seguidores|likes|verificado/);
});
it("keeps an original excerpt, escapes markup and preserves media-only access", async () => {
  reader.mockResolvedValue({
    ok: true,
    publicaciones: [
      {
        ...post,
        descripcion:
          "<script>alert(1)</script> " + "Texto original ".repeat(30),
      },
    ],
  });
  const html = await render();
  expect(html).toContain("&lt;script&gt;");
  expect(html).not.toContain("<script>");
  expect(html).toContain("…");
  reader.mockResolvedValue({
    ok: true,
    publicaciones: [
      {
        ...post,
        titulo: undefined,
        descripcion: undefined,
        multimedia: [{ url: "image" }],
      },
    ],
  });
  expect(await render()).toContain("Publicación con contenido multimedia");
});
