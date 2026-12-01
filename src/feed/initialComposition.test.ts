import {
  isInitialCompositionReady,
  withFeedDeadline,
} from "./initialComposition";
import { distributeDesktopDiscovery } from "./desktopDiscovery";
import type { FeedItem } from "./feed.interfaces";
const product = { type: "product", id: "fast-product", data: {} } as FeedItem;
const publication = {
  type: "publication",
  id: "slow-publication",
  data: { multimedia: [] },
} as unknown as FeedItem;
test("fast commerce cannot commit before the initial social response; errors and empty successes settle", () => {
  expect(
    isInitialCompositionReady([{ isPending: false }, { isPending: true }]),
  ).toBe(false);
  expect(
    isInitialCompositionReady([{ isPending: false }, { isPending: false }]),
  ).toBe(true);
  const plan = distributeDesktopDiscovery([product, publication]);
  expect(plan.main[0].items[0].id).toBe("slow-publication");
});
test("a never resolving source becomes an explicit error at its deadline", async () => {
  jest.useFakeTimers();
  const request = withFeedDeadline(new Promise(() => {}));
  const assertion = expect(request).rejects.toThrow("tardó demasiado");
  await jest.advanceTimersByTimeAsync(12000);
  await assertion;
  jest.useRealTimers();
});
test("a late response after a timed out source cannot resolve the committed promise", async () => {
  jest.useFakeTimers();
  let resolve!: (v: string) => void;
  const request = withFeedDeadline(
    new Promise<string>((r) => {
      resolve = r;
    }),
    10,
  );
  const assertion = expect(request).rejects.toThrow();
  await jest.advanceTimersByTimeAsync(10);
  await assertion;
  resolve("too late");
  await expect(request).rejects.toThrow();
  jest.useRealTimers();
});
test("continuation preserves commercial and social cards when a social retry arrives", () => {
  const previous = distributeDesktopDiscovery([product]);
  const next = distributeDesktopDiscovery([publication, product], previous);
  expect(next.main[0].items[0].id).toBe("fast-product");
  expect(next.main[1].items[0].id).toBe("slow-publication");
  expect(previous.main).toHaveLength(1);
});

test("ready social content is not blocked by pending secondary sources", () => {
  expect(
    isInitialCompositionReady(
      [
        { isPending: false },
        { isPending: false },
        { isPending: true },
        { isPending: true },
      ],
      true,
    ),
  ).toBe(true);
});
test("fast products still wait for publications even when locally eligible", () => {
  expect(
    isInitialCompositionReady(
      [
        { isPending: true },
        { isPending: false },
        { isPending: true },
        { isPending: true },
      ],
      true,
    ),
  ).toBe(false);
});
test("an empty social response can release local commerce without waiting for services", () => {
  expect(
    isInitialCompositionReady(
      [{ isPending: false }, { isPending: false }, { isPending: true }],
      true,
    ),
  ).toBe(true);
  expect(
    isInitialCompositionReady(
      [{ isPending: false }, { isPending: true }],
      false,
    ),
  ).toBe(false);
});
test("a true empty state waits for resolution of all sources", () => {
  expect(
    isInitialCompositionReady(
      [{ isPending: false }, { isPending: false }],
      false,
    ),
  ).toBe(true);
});
