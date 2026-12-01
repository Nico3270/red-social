import {
  isQualifiedExposure,
  migratePreferences,
  pruneSeenHistory,
  recordExposure,
  SEEN_HISTORY_TTL_MS,
} from "./seenHistory";
describe("bounded exposure history", () => {
  test("migrates only feed history, preserving location and preference fields", () => {
    const state = {
      ciudad: "Tunja",
      departamento: "Boyacá",
      preferencias: ["food"],
      secciones: ["s"],
      userLat: 1,
      userLong: 2,
      seenIds: ["pub-downloaded", "product-offscreen"],
    };
    expect(migratePreferences(state)).toEqual({
      ...state,
      legacySeenIds: state.seenIds,
      seenIds: [],
      seenHistory: [],
    });
  });
  test("expires impressions after 24 hours, rejects future/invalid dates and caps at 500", () => {
    expect(
      pruneSeenHistory(
        [
          { id: "old", at: 1 },
          { id: "new", at: SEEN_HISTORY_TTL_MS },
          { id: "future", at: SEEN_HISTORY_TTL_MS + 3 },
        ],
        SEEN_HISTORY_TTL_MS + 1,
      ),
    ).toEqual([{ id: "new", at: SEEN_HISTORY_TTL_MS }]);
    expect(
      recordExposure(
        Array.from({ length: 500 }, (_, i) => ({ id: `pub-${i}`, at: 10 })),
        "pub-new",
        20,
      ),
    ).toHaveLength(500);
  });
  test("refreshes an exposed item without duplicate history entries", () => {
    expect(recordExposure([{ id: "pub-a", at: 1 }], "pub-a", 2)).toEqual([
      { id: "pub-a", at: 2 },
    ]);
  });
  test("received/offscreen/briefly clipped cards do not qualify; tall cards can qualify", () => {
    expect(isQualifiedExposure(0, 500, 300, 300)).toBe(false);
    expect(isQualifiedExposure(100, 500, 300, 300)).toBe(false);
    expect(isQualifiedExposure(240, 800, 300, 300)).toBe(true);
    expect(isQualifiedExposure(300, 500, 40, 300)).toBe(false);
  });
});
