/* Test-only runtime. It never changes the application's profile route or backend. */
const fs = require("node:fs"),
  path = require("node:path"),
  cp = require("node:child_process"),
  crypto = require("node:crypto");
const root = path.resolve(__dirname, "../.."),
  review =
    process.env.PROFILE_REVIEW_DIR ||
    path.join(root, "test-results/business-profile-premium");
const phase = process.argv.includes("--reference")
  ? "reference"
  : process.argv.includes("--approved") ? "approved" : "candidate";
const runtime = path.join(review, `runtime-${phase}`),
  port = Number(process.env.PROFILE_REVIEW_PORT || (phase === "reference" ? 3470 : phase === "approved" ? 3472 : 3471));
fs.mkdirSync(runtime, { recursive: true });
const archiveFile = path.join(review, `source-${phase}.tar`);
const archive = cp.spawnSync(
  "git",
  [
    "archive",
    `--output=${archiveFile}`,
    "e0409fecf08dc1eda80190df3c1839d0d8233559",
  ],
  { cwd: root },
);
if (archive.status !== 0)
  throw new Error("Cannot export the published reference");
const extract = cp.spawnSync("tar", ["-xf", archiveFile, "-C", runtime]);
fs.unlinkSync(archiveFile);
if (extract.status !== 0)
  throw new Error(
    "Cannot prepare test runtime: " + extract.stderr.toString().slice(0, 1000),
  );
if (phase === "candidate")
  fs.cpSync(path.join(root, "src"), path.join(runtime, "src"), {
    recursive: true,
  });
if (phase === "approved") {
  const approved = cp.spawnSync("git", ["archive", "--output=" + archiveFile, "ddb475c76dce548a3f2e23adaa87349615e0193e", "src"], { cwd: root });
  if (approved.status !== 0) throw new Error("Cannot export approved Premium baseline");
  const result = cp.spawnSync("tar", ["-xf", archiveFile, "-C", runtime]);
  fs.unlinkSync(archiveFile);
  if (result.status !== 0) throw new Error("Cannot extract approved baseline");
}
if (!fs.existsSync(path.join(runtime, "node_modules")))
  fs.symlinkSync(
    path.join(root, "node_modules"),
    path.join(runtime, "node_modules"),
    "dir",
  );
const restaurant = JSON.parse(
  fs.readFileSync(path.join(__dirname, "fixtures/restaurant.json")),
);
const services = JSON.parse(
  fs.readFileSync(path.join(__dirname, "fixtures/services.json")),
).servicios;
const groupData = JSON.parse(
  fs.readFileSync(path.join(__dirname, "fixtures/groups.json")),
).groups;
const samples = JSON.parse(
  fs.readFileSync(
    path.join(
      root,
      "docs/audits/centered-feed-evidence/comparison-sample.json",
    ),
  ),
).items.filter((x) => x.type === "product");
const shoe = samples.find((x) => /bot[ií]n|sandalia|tenis|zapato|calzado/i.test(x.title));
const fashion = samples.find((x) => /blazer|camisa|blusa|vestido|ropa/i.test(x.title));
if (!shoe || !fashion) throw new Error("Frozen shoe and fashion photographs are required for coherent synthetic scenarios");
const clone = (value) => structuredClone(value);
// Test-only synthetic subgroups. The real reference has four roots and no children.
const subgroupTree = clone(restaurant.catalogPreloadData.catalogGroupsTree);
const subgroupRoot = subgroupTree.at(-1);
subgroupRoot.children = Array.from({ length: 7 }, (_, index) => ({
  ...subgroupRoot, id: `synthetic-subgroup-${index}`, slug: `subgrupo-${index}`,
  nombre: `Subgrupo sintético ${index + 1}`, parentId: subgroupRoot.id, order: index, children: [],
}));
for (const group of subgroupRoot.children) groupData[group.id] = clone(groupData[subgroupRoot.id]);
fs.writeFileSync(path.join(runtime, "profile-subgroups.json"), JSON.stringify(subgroupTree));
function synthetic(name, slug) {
  const data = clone(restaurant);
  Object.assign(data.informacionNegocio, {
    nombreNegocio: name,
    slugNegocio: slug,
    negocioId: `synthetic-${slug}`,
    descripcionNegocio:
      "Escenario sintético para revisar la presentación; no representa un comercio real.",
    facebook: "",
    instagram: "",
    tiktok: "",
    youtube: "",
    sitioWeb: "",
    configReservation: false,
    configEncuestas: false,
    telefonoNegocio: "+573000000000",
    telefonoContacto: "+573000000000",
    direccionNegocio: "Dirección sintética por confirmar",
    urlGoogleMaps: "",
    imagenPerfil: "",
    seccionesIds: [],
  });
  data.publicaciones = [];
  data.resumenPerfil = {
    productos: 0,
    publicaciones: 0,
    servicios: 0,
    reseñas: 0,
  };
  data.catalogPreloadData = {
    navigationMode: "traditional",
    hasCatalogGroups: false,
    catalogGroupsTree: [],
    isRestaurantMenuMode: false,
    initialGroupProducts: [],
  };
  data.productos = [];
  return data;
}
const shop = synthetic(
  "Estudio Ámbar · tienda sintética",
  "tienda-de-revision",
);
shop.informacionNegocio.categoriaIds = ["1"];
shop.informacionNegocio.seccionesIds = ["s153", "s5"];
shop.productos = [
  clone(restaurant.productos.find((x) => x.usaVariantes)),
  clone(restaurant.productos[0]),
];
shop.productos.forEach((product, i) =>
  Object.assign(product, {
    id: `synthetic-shop-${i}`,
    nombre: i ? "Blazer clásico" : "Botines urbanos",
    descripcion: "Producto de revisión. Escenario sintético, no disponible para pedidos reales.",
    descripcionCorta: i ? "Blazer de líneas sencillas. Escenario sintético." : "Botines para combinar a diario. Elige tu talla. Escenario sintético.",
    categoriaId: "1",
    sections: i ? ["s5"] : ["s153"],
    telefonoContacto: "+573000000000",
    negocioFotoPerfil: "",
    slug: `producto-sintetico-${i}`,
    imagenes: (i ? fashion : shoe)?.data.imagenes || product.imagenes,
    nombreNegocio: shop.informacionNegocio.nombreNegocio,
    slugNegocio: "tienda-de-revision",
    negocioId: "synthetic-tienda-de-revision",
  }),
);
shop.informacionNegocio.imagenPortada = shoe?.data.imagenes[0] || "";
shop.informacionNegocio.imagenPerfil = "";
shop.productos[0].precio = 125000;
shop.productos[1].precio = 185000;
shop.productos[0].variantes = shop.productos[0].variantes.map(
  (variant, index) => ({
    ...variant,
    id: `synthetic-size-${index}`,
    nombre: `Talla ${37 + index}`,
    sku: `BOTIN-${37 + index}`,
    precio: 125000,
    options: [
      {
        id: `synthetic-size-option-${index}`,
        nombre: "Talla",
        valor: String(37 + index),
        orden: 0,
      },
    ],
  }),
);
shop.resumenPerfil.productos = 2;
const professional = synthetic(
  "Estudio Norte · profesional sintético",
  "profesional-de-revision",
);
professional.informacionNegocio.categoriaIds = ["17"];
professional.informacionNegocio.imagenPortada = "";
professional.informacionNegocio.imagenPerfil = "";
professional.informacionNegocio.descripcionNegocio =
  "Asesoría de diseño para espacios que se adaptan a ti. Explora los servicios y consulta la opción que necesitas. Escenario sintético.";
professional.resumenPerfil.servicios = 2;
const sparse = synthetic(
  "Taller Aurora · datos escasos sintéticos",
  "negocio-datos-escasos",
);
Object.assign(sparse.informacionNegocio, {
  descripcionNegocio: "",
  imagenPortada: "",
  imagenPerfil: "",
  categoriaIds: [],
  ciudadNegocio: "",
  departamentoNegocio: "",
  direccionNegocio: "",
  telefonoContacto: "",
  telefonoNegocio: "",
  urlGoogleMaps: "",
});
const scenarios = Object.fromEntries(
  [restaurant, shop, professional, sparse].map((data) => [
    data.informacionNegocio.slugNegocio,
    data,
  ]),
);
const fixtures = {
  scenarios,
  services: {
    [restaurant.informacionNegocio.slugNegocio]: services,
    "profesional-de-revision": services.slice(0, 2).map((service, i) => ({
      ...service,
      id: `synthetic-service-${i}`,
      multimedia: [],
      titulo: i ? "Proyecto de interiorismo" : "Consulta de diseño",
      descripcion: [
        i
          ? "Propuesta de distribución y materiales para tu espacio. Escenario sintético."
          : "Revisamos tus ideas y definimos los siguientes pasos. Escenario sintético.",
      ],
      negocioSlug: "profesional-de-revision",
      nombreNegocio: professional.informacionNegocio.nombreNegocio,
      telefonoNegocio: "+573000000000",
      negocioFotoPerfil: "",
    })),
  },
};
fs.writeFileSync(
  path.join(runtime, "profile-fixtures.json"),
  JSON.stringify(fixtures),
);
function rawRow(product, index) {
  return {
    id: product.id,
    productId: product.id,
    order: index,
    isFeatured: Boolean(product.isFeatured),
    product: {
      ...product,
      categoryId: product.categoriaId,
      imagenes: product.imagenes.map((url) => ({ url })),
      secciones: product.sections.map((sectionId) => ({ sectionId })),
      negocio: {
        nombre: product.nombreNegocio,
        slug: product.slugNegocio,
        telefonoContacto: product.telefonoContacto,
        fotoPerfil: product.negocioFotoPerfil,
      },
    },
  };
}
fs.writeFileSync(
  path.join(runtime, "profile-group-responses.json"),
  JSON.stringify(
    Object.fromEntries(
      Object.entries(groupData).map(([id, products]) => [
        id,
        products.map(rawRow),
      ]),
    ),
  ),
);
const actionPath = path.join(
  runtime,
  "src/actions/catalogGroups/getGroupProductsPublic.ts",
);
const actionSource = fs.readFileSync(actionPath, "utf8"),
  actionIndex = actionSource.indexOf(
    "export async function getGroupProductsPublic(",
  );
fs.writeFileSync(
  actionPath,
  actionSource.slice(0, actionIndex) +
    `export async function getGroupProductsPublic(groupId: string, _slug: string): Promise<GetGroupProductsResponse> {\nconst data = (await import("../../../profile-group-responses.json")).default as unknown as Record<string, PublicCatalogGroupProduct[]>; return { ok: true, message: "Frozen public inventory in isolated review", products: data[groupId] || [] };\n}\n`,
);
const routePath = path.join(
  runtime,
  "src/app/(catalogo)/perfil/[slug]/page.tsx",
);
const profilePageClass = fs
  .readFileSync(routePath, "utf8")
  .match(/<div className="([^"]+)">(?:(?!<\/div>)[\s\S])*?<Suspense/)?.[1];
if (!profilePageClass)
  throw new Error("Cannot preserve the source profile page wrapper");
fs.writeFileSync(
  routePath,
  `import PerfilUsuarioHeader from "@/ui/components/perfil-usuario-header/PerfilUsuarioHeader";
import { cookies } from "next/headers";
import fixture from "../../../../../profile-fixtures.json";
import subgroupTree from "../../../../../profile-subgroups.json";
import type { ComponentProps } from "react";
export default async function Page({params, searchParams}: {params: Promise<{slug: string}>; searchParams: Promise<{tab?: string; group?: string; section?: string; reviewGeneric?: string; reviewSubgroups?: string}>}) {
 const {slug}=await params; const query=await searchParams; const data=(fixture.scenarios as Record<string, unknown>)[slug] || fixture.scenarios[${JSON.stringify(restaurant.informacionNegocio.slugNegocio)}];
 const profileData = data as ComponentProps<typeof PerfilUsuarioHeader>;
 const reviewCookies = await cookies();
 const generic = query.reviewGeneric || reviewCookies.get("profile-review-generic")?.value === "1";
 const subgroups = query.reviewSubgroups || reviewCookies.get("profile-review-subgroups")?.value === "1";
 const renderedData = {...profileData, catalogPreloadData: {...profileData.catalogPreloadData!, ...(generic ? {isRestaurantMenuMode: false} : {}), ...(subgroups ? {catalogGroupsTree: subgroupTree} : {})}};
 return <div className=${JSON.stringify(profilePageClass)}><PerfilUsuarioHeader {...renderedData} initialTab={query.tab} initialGroupSlug={query.group} initialSectionSlug={query.section}/></div>;
}
`,
);
const apiRoutes = {
  "getServiciosBySlug/route.ts": `export async function GET(request: Request) { const slug=new URL(request.url).searchParams.get("slug") || ""; const f=(await import("../../../../profile-fixtures.json")).default;return Response.json({servicios:(f.services as Record<string, unknown>)[slug] || []}); }`,
  "productos/[slug]/route.ts": `export async function GET(request: Request, {params}: {params: Promise<{slug: string}>}) { const {slug}=await params;const u=new URL(request.url);const f=(await import("../../../../../profile-fixtures.json")).default;const data=(f.scenarios as Record<string,{productos: unknown[]}>)[slug];const skip=Number(u.searchParams.get("skip") || 0), take=Number(u.searchParams.get("take") || 10); return Response.json({products:(data?.productos || []).slice(skip,skip+take)}); }`,
};
for (const [name, code] of Object.entries(apiRoutes)) {
  const file = path.join(runtime, "src/app/api", name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, code);
}
fs.copyFileSync(
  path.join(root, "scripts/business-entry-audit/block-outbound.cjs"),
  path.join(runtime, "block-outbound.cjs"),
);
fs.writeFileSync(
  path.join(review, `${phase}-provenance.json`),
  JSON.stringify(
    {
      phase,
      base: "e0409fecf08dc1eda80190df3c1839d0d8233559",
      root,
      runtime,
      port,
      productionWrites: false,
      ephemeralRoute: true,
      mockedBoundaries: [
        "profile SSR data",
        "group read action",
        "product and service read APIs",
        "browser auth/follow boundaries",
      ],
      sourceFiles: cp
        .execFileSync("git", ["diff", "--name-only", "HEAD", "--", "src"], {
          cwd: root,
          encoding: "utf8",
        })
        .trim()
        .split("\n")
        .filter(Boolean),
    },
    null,
    2,
  ),
);
if (process.argv.includes("--prepare-only")) {
  console.log(runtime);
  process.exit(0);
}
const env = {
  PATH: process.env.PATH,
  HOME: process.env.HOME,
  NODE_ENV: "development",
  NEXT_TELEMETRY_DISABLED: "1",
  AUTH_SECRET: crypto.randomBytes(48).toString("hex"),
  AUTH_TRUST_HOST: "true",
  NEXTAUTH_URL: `http://127.0.0.1:${port}`,
  DATABASE_URL: "postgresql://isolated:isolated@127.0.0.1:1/no_remote_database",
  OPENAI_API_KEY: "sk-isolated-no-provider",
  RESEND_API_KEY: "re_isolated_no_provider",
  NODE_OPTIONS: `--require=${path.join(runtime, "block-outbound.cjs")}`,
};
const child = cp.spawn(
  process.execPath,
  [
    path.join(root, "node_modules/next/dist/bin/next"),
    "dev",
    "--hostname",
    "127.0.0.1",
    "--port",
    String(port),
  ],
  { cwd: runtime, env, stdio: "inherit" },
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code || 0));
