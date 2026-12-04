jest.mock("server-only", () => ({}), { virtual: true });
const mockBusinesses = jest.fn(), mockProducts = jest.fn(),
  mockCategories = jest.fn(), mockSurveys = jest.fn();
jest.mock("@/lib/prisma", () => ({
  __esModule: true,
  default: {
    negocio: { findMany: mockBusinesses }, product: { findMany: mockProducts },
    category: { findMany: mockCategories }, encuesta: { findMany: mockSurveys },
  },
}));
import { publicSitemapEntries } from "./publicSitemap";
import { GET } from "@/app/api/public-sitemap/route";

const oldSite = process.env.SITE_URL;
beforeEach(() => {
  jest.resetAllMocks();
  mockBusinesses.mockResolvedValue([]);
  mockProducts.mockResolvedValue([]);
  mockCategories.mockResolvedValue([]);
  mockSurveys.mockResolvedValue([]);
  process.env.SITE_URL = "https://myckeo.example.test";
});
afterAll(() => {
  if (oldSite === undefined) delete process.env.SITE_URL;
  else process.env.SITE_URL = oldSite;
});

it("keeps one survey URL per business with its most recent modification, as main's generator does", async () => {
  const latest = new Date("2026-12-03T00:00:00Z");
  mockSurveys.mockResolvedValue([
    { negocio: { slug: "comercio-ficticio" }, updatedAt: latest },
    { negocio: { slug: "comercio-ficticio" }, updatedAt: new Date("2026-12-01T00:00:00Z") },
  ]);
  const entries = await publicSitemapEntries();
  expect(entries.filter(e => e.path === "/encuestas/comercio-ficticio")).toEqual([
    { path: "/encuestas/comercio-ficticio", updatedAt: latest },
  ]);
});

it("keeps the existing 50,000 URL safeguard instead of serving an oversized live sitemap", async () => {
  mockProducts.mockResolvedValue(Array.from({ length: 50000 }, (_, i) => ({
    slug: `producto-ficticio-${i}`, updatedAt: new Date("2026-12-03T00:00:00Z"),
  })));
  await expect(GET()).rejects.toThrow("50000");
});
