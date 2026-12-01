import { readFileSync } from "node:fs";
import path from "node:path";

export type SmokeCatalogGroupsProfileStatus =
  | "existing"
  | "bootstrapped"
  | "missing";

export interface SmokeProductFixture {
  slug: string;
  name: string;
  hasWhatsApp: boolean;
  hasVariants: boolean;
  isOutOfStock: boolean;
}

export interface SmokeGroupTargetFixture {
  id: string;
  slug: string;
  name: string;
  rootName: string;
  sampleProduct: SmokeProductFixture;
}

export interface SmokeProfileFixture {
  slug: string;
  businessName: string;
}

export interface TraditionalSmokeProfileFixture extends SmokeProfileFixture {
  product: SmokeProductFixture;
}

export interface CatalogGroupsSmokeProfileFixture extends SmokeProfileFixture {
  fixtureSource: Exclude<SmokeCatalogGroupsProfileStatus, "missing">;
  fallbackTarget: SmokeGroupTargetFixture;
  ungroupedSampleProduct?: SmokeProductFixture | null;
}

export interface SmokeFixtures {
  isolation: { runId: string; attempt: string };
  fixtureVersion: number;
  generatedAt: string;
  invalidGroupSlug: string;
  catalogGroupsProfileStatus: SmokeCatalogGroupsProfileStatus;
  catalogGroupsProfileReason?: string;
  traditionalProfile: TraditionalSmokeProfileFixture;
  catalogGroupsProfile?: CatalogGroupsSmokeProfileFixture | null;
  restaurantProfile: CatalogGroupsSmokeProfileFixture;
}

// Runtime loading keeps ordinary app builds/typecheck independent of a generated
// smoke manifest. Only Playwright requires that bootstrap has already produced it.
let fixturesData: SmokeFixtures;
try {
  fixturesData = JSON.parse(
    readFileSync(
      path.resolve(process.cwd(), "e2e/smoke/.generated/fixtures.json"),
      "utf8",
    ),
  ) as SmokeFixtures;
} catch {
  throw new Error(
    "SMOKE_FIXTURES_MISSING: run the isolated fixture bootstrap before Playwright.",
  );
}
export const smokeFixtures = fixturesData;
if (
  smokeFixtures.isolation?.runId !== process.env.SMOKE_RUN_ID ||
  smokeFixtures.isolation?.attempt !== process.env.SMOKE_RUN_ATTEMPT ||
  !smokeFixtures.catalogGroupsProfile?.ungroupedSampleProduct ||
  !smokeFixtures.restaurantProfile.ungroupedSampleProduct ||
  !smokeFixtures.traditionalProfile.product.hasWhatsApp
) {
  throw new Error(
    "SMOKE_FIXTURES_INCOMPLETE: generate complete fixtures for this isolated execution.",
  );
}

export function getCatalogGroupsProfileFixture(): CatalogGroupsSmokeProfileFixture | null {
  return smokeFixtures.catalogGroupsProfile ?? null;
}

export function getCatalogGroupsProfileSkipReason(): string | null {
  if (smokeFixtures.catalogGroupsProfile) {
    return null;
  }

  return (
    smokeFixtures.catalogGroupsProfileReason ??
    "No hay fixture de CatalogGroups no-restaurante disponible para esta base."
  );
}

export function getTraditionalProfileUrl(slug: string, search = ""): string {
  return `/perfil/${slug}${search}`;
}

export function getProductDetailUrl(slug: string): string {
  return `/producto/${slug}`;
}
