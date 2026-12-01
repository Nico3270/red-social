import {
  getGeographicPage,
  type FeedPageParams,
  type FeedFetchers,
} from "./feedPage";
type Row = { id: string };
const params: FeedPageParams = {
  ciudad: "Tunja",
  departamento: "Boyacá",
  limit: 2,
  seenIds: ["pub-local-a", "pub-local-b"],
  allowSeenReplay: true,
};
const rank = (items: Row[]) => items.map((item) => ({ item, score: 0 }));
function sources(rows: Row[][]): FeedFetchers<Row> {
  return rows.map((tier) =>
    jest.fn(async (p: FeedPageParams) => {
      const excluded = p.seenIds.map((id) => id.replace(/^pub-/, ""));
      return tier
        .filter((r) =>
          p.onlyIds ? p.onlyIds.includes(r.id) : !excluded.includes(r.id),
        )
        .slice(p.cursor ? tier.findIndex((r) => r.id === p.cursor) + 1 : 0)
        .slice(0, p.limit);
    }),
  ) as unknown as FeedFetchers<Row>;
}
test("replays exhausted local social history before any external publication while commerce can remain", async () => {
  const fetchers = sources([
    [{ id: "local-a" }, { id: "local-b" }],
    [{ id: "dept-a" }],
    [{ id: "national-a" }],
  ]);
  const first = await getGeographicPage("publications", params, fetchers, rank);
  expect(first.rankedItems.map((r) => r.item.id)).toEqual([
    "local-a",
    "local-b",
  ]);
  expect(fetchers[0]).toHaveBeenCalledTimes(2);
  const next = await getGeographicPage(
    "publications",
    { ...params, cursor: first.nextCursor },
    fetchers,
    rank,
  );
  expect(next.rankedItems.map((r) => r.item.id)).toEqual([
    "dept-a",
    "national-a",
  ]);
});
test("prioritizes new local publications when available without replaying the same traversal", async () => {
  const fetchers = sources([[{ id: "new-local" }, { id: "local-a" }], [], []]);
  const page = await getGeographicPage("publications", params, fetchers, rank);
  expect(page.rankedItems.map((r) => r.item.id)).toEqual(["new-local"]);
  expect(fetchers[0]).toHaveBeenCalledTimes(1);
});
test("empty social data stays empty; errors propagate instead of inventing activity", async () => {
  expect(
    (
      await getGeographicPage(
        "publications",
        params,
        sources([[], [], []]),
        rank,
      )
    ).rankedItems,
  ).toEqual([]);
  const failure = async () => {
    throw new Error("social unavailable");
  };
  await expect(
    getGeographicPage(
      "publications",
      params,
      [failure, failure, failure],
      rank,
    ),
  ).rejects.toThrow("social unavailable");
});

test("commercial recovery waits for all novelty scopes and never resets social history", async () => {
  const commercial = {
    ...params,
    seenIds: ["product-local-a", "product-local-b", "pub-social-old"],
  };
  const fetchers = sources([[{ id: "local-a" }, { id: "local-b" }], [], []]);
  const page = await getGeographicPage("products", commercial, fetchers, rank);
  expect(page.rankedItems.map((row) => row.item.id)).toEqual([
    "local-a",
    "local-b",
  ]);
  expect(commercial.seenIds).toEqual([
    "product-local-a",
    "product-local-b",
    "pub-social-old",
  ]);
});
test("commercial novelty in another scope is preferred to repeated local products", async () => {
  const commercial = { ...params, seenIds: ["product-local-a"] };
  const page = await getGeographicPage(
    "products",
    commercial,
    sources([[{ id: "local-a" }], [{ id: "new-dept" }], []]),
    rank,
  );
  expect(page.rankedItems.map((row) => row.item.id)).toEqual(["new-dept"]);
});
test("commercial recovery preserves cursor buffers and terminates without duplicates", async () => {
  const rows = [{ id: "local-a" }, { id: "local-b" }, { id: "local-c" }];
  const commercial = {
    ...params,
    seenIds: rows.map((row) => `product-${row.id}`),
  };
  const fetchers = sources([rows, [], []]);
  const first = await getGeographicPage("products", commercial, fetchers, rank);
  const second = await getGeographicPage(
    "products",
    { ...commercial, cursor: first.nextCursor },
    fetchers,
    rank,
  );
  expect(
    [...first.rankedItems, ...second.rankedItems].map((row) => row.item.id),
  ).toEqual(rows.map((row) => row.id));
  expect(second.nextCursor).toBeUndefined();
});
