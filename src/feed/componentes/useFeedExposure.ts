"use client";
import { useEffect, useRef, type RefObject } from "react";
import { EXPOSURE_DWELL_MS, isQualifiedExposure } from "../seenHistory";
import { buildSeenFeedId } from "../feed-ids";
import type { FeedItem } from "../feed.interfaces";
/** Observe DOM cards, not query receipts. Timers stop on scroll-out, hidden
 * documents, scope changes and unmount; the traversal ledger is separate. */
export function useFeedExposure(
  root: RefObject<HTMLDivElement>,
  scope: string,
  items: FeedItem[],
  onExpose: (id: string) => void,
) {
  const callback = useRef(onExpose);
  callback.current = onExpose;
  useEffect(() => {
    const host = root.current;
    if (!host) return;
    const completed = new Set<string>();
    const timers = new Map<Element, ReturnType<typeof setTimeout>>();
    const stop = (element: Element) => {
      clearTimeout(timers.get(element));
      timers.delete(element);
    };
    const qualifies = (element: Element) => {
      const rect = element.getBoundingClientRect();
      const header = document.querySelector("header")?.getBoundingClientRect();
      const top = header && header.top <= 0 ? Math.max(0, header.bottom) : 0;
      return (
        document.visibilityState === "visible" &&
        isQualifiedExposure(
          Math.max(
            0,
            Math.min(rect.bottom, innerHeight) - Math.max(rect.top, top),
          ),
          rect.height,
          Math.max(
            0,
            Math.min(rect.right, innerWidth) - Math.max(rect.left, 0),
          ),
          rect.width,
        )
      );
    };
    const update = () =>
      host.querySelectorAll("[data-feed-item-key]").forEach((element) => {
        const id = element.getAttribute("data-feed-seen-id");
        if (!id || completed.has(id)) return;
        if (!qualifies(element)) {
          stop(element);
          return;
        }
        if (!timers.has(element))
          timers.set(
            element,
            setTimeout(() => {
              timers.delete(element);
              if (element.isConnected && qualifies(element)) {
                completed.add(id);
                callback.current(id);
              }
            }, EXPOSURE_DWELL_MS),
          );
      });
    // IO schedules the same qualification check; scroll handles header occlusion.
    const observer = new IntersectionObserver(update, {
      threshold: [0, 0.25, 0.5, 0.75, 1],
    });
    const observe = () => {
      host
        .querySelectorAll("[data-feed-item-key]")
        .forEach((e) => observer.observe(e));
      update();
    };
    const mutations = new MutationObserver(observe);
    mutations.observe(host, { childList: true, subtree: true });
    observe();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      mutations.disconnect();
      timers.forEach(clearTimeout);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [root, scope]);
  // The stable DOM marker carries a typed key for every presentation.
  useEffect(() => {
    const host = root.current;
    if (!host) return;
    const ids = new Map(
      items.map((item) => [
        `${item.type}-${item.id}`,
        buildSeenFeedId(item.type, item.id),
      ]),
    );
    host.querySelectorAll("[data-feed-item-key]").forEach((e) => {
      const id = ids.get(e.getAttribute("data-feed-item-key")!);
      if (id) e.setAttribute("data-feed-seen-id", id);
    });
  }, [root, items]);
}
