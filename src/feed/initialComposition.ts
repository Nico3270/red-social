export const FEED_SOURCE_TIMEOUT_MS = 12000;
/** Query promises may settle independently; commit the initial composition once
 * every source has either data or an explicit failure. A hung action is bounded. */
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
) {
  return sources.every((source) => !source.isPending);
}
