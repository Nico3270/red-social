import { writeFile } from "node:fs/promises";
import { distributeDesktopDiscovery } from "../../src/feed/desktopDiscovery";
import {
  getGeographicPage,
  type FeedPageParams,
  type FeedFetchers,
} from "../../src/feed/actions/feedPage";
import type { FeedItem } from "../../src/feed/feed.interfaces";
const root = "/home/nico/myckeo-evidence/social-ui-polish-v1-20261201";
async function main() {
  const { distributeDesktopDiscovery: baseline } = await import(
    root + "/baselineDesktop.ts"
  );
  const { getGeographicPage: baselinePage } = await import(
    root + "/baselinePage.ts"
  );
  const product = (id: string) =>
    ({ id, type: "product", data: {}, score: 1, locationTier: 0 }) as FeedItem;
  const publication = (id: string) =>
    ({
      id,
      type: "publication",
      data: { multimedia: [] },
      score: 1,
      locationTier: 0,
    }) as unknown as FeedItem;
  const commerce = [
    "product-a",
    "product-b",
    "product-c",
    "product-d",
    "product-e",
  ].map(product);
  const social = ["social-a", "social-b"].map(publication);
  const first = baseline(commerce);
  const before = baseline([...commerce, ...social], first);
  const after = distributeDesktopDiscovery([...commerce, ...social]);
  const summarize = (plan: ReturnType<typeof distributeDesktopDiscovery>) => ({
    main: plan.main.map((block) => ({
      kind: block.kind,
      ids: block.items.map((i) => i.id),
    })),
    side: plan.side.map((i) => i.id),
  });
  const data = [
    [{ id: "social-a" }, { id: "social-b" }],
    [{ id: "social-dept" }],
    [{ id: "social-country" }],
  ];
  const fetchers: FeedFetchers<{ id: string }> = data.map(
    (rows) => async (p: FeedPageParams) =>
      rows
        .filter((row) =>
          p.onlyIds ? p.onlyIds.includes(row.id) : !p.seenIds.includes(row.id),
        )
        .slice(0, p.limit),
  ) as unknown as FeedFetchers<{ id: string }>;
  const params: FeedPageParams = {
    ciudad: "Tunja",
    departamento: "Boyacá",
    limit: 10,
    seenIds: ["pub-social-a", "pub-social-b"],
    allowSeenReplay: true,
  };
  const rank = (items: { id: string }[]) =>
    items.map((item) => ({ item, score: 1 }));
  const historicalBefore = await baselinePage(
    "publications",
    params,
    fetchers,
    rank,
  );
  const historicalAfter = await getGeographicPage(
    "publications",
    params,
    fetchers,
    rank,
  );
  await writeFile(
    root + "/controlled-trace.json",
    JSON.stringify(
      {
        fixture: "synthetic, no private account",
        history: {
          excluded: params.seenIds,
          commerceRemaining: commerce.map((i) => i.id),
          beforeReceived: historicalBefore.rankedItems.map(
            (r: { item: { id: string } }) => r.item.id,
          ),
          afterReceived: historicalAfter.rankedItems.map((r) => r.item.id),
          cityGateKeepsOnly: data[0].map((r) => r.id),
        },
        responseOrder: [
          { source: "products", atMs: 50, received: commerce.map((i) => i.id) },
          {
            source: "publications",
            atMs: 1200,
            received: social.map((i) => i.id),
          },
        ],
        initialCompositionBefore: summarize(before),
        initialCompositionAfter: summarize(after),
      },
      null,
      2,
    ),
  );
}
main();
