const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const { request } = require("@playwright/test");
const review =
  process.env.PROFILE_REVIEW_DIR ||
  path.resolve(__dirname, "../../test-results/business-profile-premium");
const slug = "parrilla-internacional-tunja-tunja-r3jq";
fs.mkdirSync(path.join(review, "media"), { recursive: true });
const manifestPath = path.join(review, "media-manifest.json"),
  manifest = fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath))
    : {};
const pending = new Map();
async function media(url) {
  if (manifest[url]) return manifest[url];
  if (pending.has(url)) return pending.get(url);
  const promise = (async () => {
    const c = await request.newContext();
    try {
      const response = await c.get(url, { timeout: 30000 });
      if (!response.ok()) return null;
      const bytes = await response.body(),
        mime = response.headers()["content-type"] || "application/octet-stream";
      if (bytes.length > 12 * 1024 * 1024)
        throw new Error("Media exceeds bounded review cache");
      const file =
        crypto.createHash("sha256").update(url).digest("hex") + ".asset";
      fs.writeFileSync(path.join(review, "media", file), bytes);
      const item = {
        file,
        mime,
        bytes: bytes.length,
        sha256: crypto.createHash("sha256").update(bytes).digest("hex"),
      };
      manifest[url] = item;
      fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
      return item;
    } finally {
      await c.dispose();
    }
  })();
  pending.set(url, promise);
  return promise;
}
async function setup(browser, width, phase = "candidate", owner = false) {
  const base = `http://127.0.0.1:${process.env.PROFILE_REVIEW_PORT || (phase === "reference" ? 3470 : 3471)}`,
    context = await browser.newContext({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
  await context.addInitScript(() => {
    localStorage.setItem(
      "preferences-storage",
      JSON.stringify({
        state: {
          ciudad: "Tunja",
          departamento: "Boyacá",
          preferencias: [],
          secciones: [],
          seenIds: [],
          userLat: null,
          userLong: null,
        },
        version: 0,
      }),
    );
  });
  const log = { errors: [], console: [], blocked: [], httpFailures: [] };
  await context.addCookies([
    { name: "myckeo-consent", value: "true", domain: "127.0.0.1", path: "/" },
  ]);
  await context.route("**/*", async (route) => {
    const q = route.request(),
      u = new URL(q.url());
    if (u.pathname === "/api/auth/session")
      return route.fulfill({
        json: owner
          ? {
              user: {
                id: "synthetic-review-owner",
                name: "Propietario de revisión",
                nombre: "Propietario",
                apellido: "Sintético",
                role: "negocio",
                negocioSlug: slug,
                negocioId: "5506619e-3b3a-4e87-adb4-325396a98c26",
                negocioNombre: "Pariila Internacional Tunja",
                hasManagedBusiness: true,
                perfilCompleto: true,
                isPlaceholder: false,
              },
              expires: "2030-01-01T00:00:00.000Z",
            }
          : null,
      });
    if (/\/api\/(user\/follows|follows)/.test(u.pathname))
      return route.fulfill({ json: [] });
    if (u.pathname.startsWith("/api/publicaciones/")) {
      const first = require("./fixtures/restaurant.json").publicaciones;
      const rest =
        require("./fixtures/publications-continuation.json").publicaciones;
      const skip = Number(u.searchParams.get("skip") || 0),
        take = Number(u.searchParams.get("take") || 10);
      return route.fulfill({
        json: {
          ok: true,
          publicaciones: [...first, ...rest].slice(skip, skip + take),
        },
      });
    }
    if (u.pathname.startsWith("/api/resenasPrueba/")) {
      const data = require("./fixtures/reviews.json");
      return route.fulfill({
        json: data[u.pathname.split("/").pop()] || {
          ok: false,
          message: "No public fixture for this review",
        },
      });
    }
    if (u.pathname.includes("/api/interacciones"))
      return route.fulfill({ json: { comentarios: [], hasMore: false } });
    let source =
      u.hostname === "res.cloudinary.com"
        ? q.url()
        : u.pathname === "/_next/image"
          ? u.searchParams.get("url")
          : null;
    if (source?.startsWith("https://res.cloudinary.com/")) {
      const asset = await media(source);
      if (!asset)
        return route.fulfill({ status: 404, body: "Public asset unavailable" });
      const bytes = fs.readFileSync(path.join(review, "media", asset.file));
      const range = q.headers().range?.match(/^bytes=(\d+)-(\d*)$/);
      if (range) {
        const start = Number(range[1]),
          end = range[2]
            ? Math.min(Number(range[2]), bytes.length - 1)
            : bytes.length - 1;
        return route.fulfill({
          status: 206,
          contentType: asset.mime,
          headers: {
            "access-control-allow-origin": "*",
            "accept-ranges": "bytes",
            "content-range": `bytes ${start}-${end}/${bytes.length}`,
          },
          body: bytes.subarray(start, end + 1),
        });
      }
      return route.fulfill({
        contentType: asset.mime,
        headers: {
          "access-control-allow-origin": "*",
          "accept-ranges": "bytes",
        },
        body: bytes,
      });
    }
    if (u.origin !== base) {
      log.blocked.push({ url: u.origin + u.pathname, method: q.method() });
      return route.abort();
    }
    if (!["GET", "HEAD"].includes(q.method())) {
      let args;
      try {
        args = JSON.parse(q.postData());
      } catch {}
      if (
        q.headers()["next-action"] &&
        Array.isArray(args) &&
        typeof args[0] === "string" &&
        typeof args[1] === "string" &&
        args[1] === slug
      )
        return route.continue();
      log.blocked.push({ url: u.pathname, method: q.method() });
      return route.fulfill({
        status: 403,
        body: "Isolated review blocks writes",
      });
    }
    return route.continue();
  });
  const p = await context.newPage();
  p.on("pageerror", (e) => log.errors.push(e.stack || e.message));
  p.on("console", (m) => {
    if (["error", "warning"].includes(m.type()))
      log.console.push({ type: m.type(), text: m.text().slice(0, 1200) });
  });
  p.on("response", (r) => {
    if (r.status() >= 400)
      log.httpFailures.push({ url: r.url(), status: r.status() });
  });
  return { context, p, base, log };
}
async function settled(p) {
  await p.waitForTimeout(1000);
  await p.evaluate(() =>
    Promise.race([
      document.fonts.ready,
      new Promise((r) => setTimeout(r, 3000)),
    ]),
  );
  await p.evaluate(() =>
    Promise.race([
      Promise.all(
        [...document.images]
          .filter((i) => {
            const r = i.getBoundingClientRect();
            return r.width && r.top < innerHeight && r.bottom > 0;
          })
          .map((i) => i.decode().catch(() => {})),
      ),
      new Promise((r) => setTimeout(r, 8000)),
    ]),
  );
}
async function open(p, base, query = "", business = slug, { waitForMedia = true } = {}) {
  const r = await p.goto(`${base}/perfil/${business}${query}`, {
    waitUntil: "domcontentloaded",
    timeout: 120000,
  });
  if (r.status() !== 200) throw new Error(`Profile returned ${r.status()}`);
  await p.getByRole("heading", { level: 1 }).waitFor({ timeout: 60000 });
  await p.waitForFunction(() => {
    const title = document.querySelector("h1");
    return (
      title && Object.keys(title).some((key) => key.startsWith("__reactFiber"))
    );
  });
  if (await p.locator("[data-business-profile]").count())
    await p.waitForFunction(
      () =>
        !!document
          .querySelector("[data-business-profile]")
          ?.style.getPropertyValue("--business-profile-sticky-offset"),
    );
  if (waitForMedia) await settled(p);
  await p.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  });
}
async function metrics(p) {
  return p.evaluate(() => {
    const rect = (e) => e?.getBoundingClientRect().toJSON();
    const visible = (e) => {
      const r = e.getBoundingClientRect();
      return r.width && r.height;
    };
    const header = [...document.querySelectorAll("header")].find(visible);
    const firstProduct = document.querySelector(
      "[data-product-variant=business_profile]",
    );
    const sticky = document.querySelector(
      '[data-testid="restaurant-group-nav"]',
    );
    return {
      url: location.href,
      scrollY,
      width: innerWidth,
      overflow: document.documentElement.scrollWidth > innerWidth,
      header: rect(header),
      firstProduct: rect(firstProduct),
      groupNav: rect(sticky),
      stickyTop: sticky && getComputedStyle(sticky).top,
      profileOffset:
        document.querySelector("[data-business-profile]") &&
        getComputedStyle(
          document.querySelector("[data-business-profile]"),
        ).getPropertyValue("--business-profile-sticky-offset"),
      bottom: rect(document.querySelector("[data-mobile-bottom]")),
      images: [...document.images]
        .filter((i) => {
          const r = i.getBoundingClientRect();
          return r.width && r.top < innerHeight && r.bottom > 0;
        })
        .map((i) => ({
          complete: i.complete,
          width: i.naturalWidth,
          src: i.currentSrc,
        })),
      products: [
        ...document.querySelectorAll("[data-product-variant=business_profile]"),
      ].map((e) =>
        e.querySelector('a[href*="/producto/"]')?.getAttribute("href"),
      ),
    };
  });
}
module.exports = { setup, settled, open, metrics, review, slug };
