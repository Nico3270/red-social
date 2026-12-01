/** Browser history is a novelty hint, never the deduplication ledger of a traversal. */
export interface SeenExposure {
  id: string;
  at: number;
}
export const SEEN_HISTORY_TTL_MS = 24 * 60 * 60 * 1000;
export const SEEN_HISTORY_LIMIT = 500;
export const EXPOSURE_DWELL_MS = 1000;
export function pruneSeenHistory(
  value: SeenExposure[],
  now = Date.now(),
): SeenExposure[] {
  return value
    .filter(
      (entry) =>
        typeof entry?.id === "string" &&
        Number.isFinite(entry.at) &&
        entry.at <= now &&
        now - entry.at < SEEN_HISTORY_TTL_MS,
    )
    .slice(-SEEN_HISTORY_LIMIT);
}
export function recordExposure(
  history: SeenExposure[],
  id: string,
  now = Date.now(),
) {
  return [
    ...pruneSeenHistory(history, now).filter((entry) => entry.id !== id),
    { id, at: now },
  ].slice(-SEEN_HISTORY_LIMIT);
}
/** V0 IDs had neither timestamps nor proof of exposure. Retain them for audit,
 * but do not turn downloaded cards into fresh confirmed impressions. */
export function migratePreferences(value: unknown) {
  const state = (value && typeof value === "object" ? value : {}) as Record<
    string,
    unknown
  >;
  const history = pruneSeenHistory(
    Array.isArray(state.seenHistory) ? state.seenHistory : [],
  );
  return {
    ...state,
    legacySeenIds: Array.isArray(state.seenIds)
      ? state.seenIds.filter((id) => typeof id === "string").slice(-500)
      : [],
    seenHistory: history,
    seenIds: history.map((entry) => entry.id),
  };
}
/** Large cards qualify once >= min(50% of the card, 240 CSS px) is visible. */
export function isQualifiedExposure(
  visibleHeight: number,
  cardHeight: number,
  visibleWidth: number,
  cardWidth: number,
) {
  return (
    cardHeight > 0 &&
    cardWidth > 0 &&
    visibleHeight >= Math.min(cardHeight * 0.5, 240) &&
    visibleWidth >= cardWidth * 0.5
  );
}
