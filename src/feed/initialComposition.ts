export const FEED_SOURCE_TIMEOUT_MS = 12000;
/** Query promises may settle independently; commit the initial composition once
 * social source has settled and eligible local data exists. Secondary sources
 * must not hold useful content; only a true empty state waits for all sources. */
export async function withFeedDeadline<T>(
  request: Promise<T>,
  timeout = FEED_SOURCE_TIMEOUT_MS,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      request,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () =>
            reject(
              new Error("Esta sección tardó demasiado. Vuelve a intentarlo."),
            ),
          timeout,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
export function isInitialCompositionReady(
  sources: Array<{ isPending: boolean }>,
  hasEligibleItems = false,
) {
  // Callers put publications first. Never seed commerce ahead of an unresolved
  // social response; geographic eligibility is decided before this boundary.
  if (sources[0]?.isPending) return false;
  return hasEligibleItems || sources.every((source) => !source.isPending);
}
