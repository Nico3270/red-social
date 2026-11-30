"use client";

import { useLayoutEffect, useState } from "react";

/** Reveal the selected direct child without scrolling any ancestor or moving focus. */
export function useActiveHorizontalItem(activeKey: string | null | undefined) {
  const [rail, setRail] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    if (!rail) return;
    const active = rail.querySelector<HTMLElement>(
      ':scope > [aria-pressed="true"]',
    );
    if (!active) return;

    const reveal = () => {
      if (!rail.clientWidth || rail.scrollWidth <= rail.clientWidth) return;
      const railRect = rail.getBoundingClientRect();
      const itemRect = active.getBoundingClientRect();
      const left = railRect.left + rail.clientLeft;
      const right = left + rail.clientWidth;
      // An oversized item has one stable alignment instead of alternating edges.
      const delta =
        itemRect.left < left || itemRect.width > rail.clientWidth
          ? itemRect.left - left
          : Math.max(0, itemRect.right - right);
      if (Math.abs(delta) < 1) return;
      // Instant for all users, including prefers-reduced-motion. Only this
      // rail's horizontal offset changes; scrollIntoView would scroll ancestors.
      rail.scrollTo({ left: rail.scrollLeft + delta, behavior: "instant" });
    };

    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(rail);
    // A neighbour changing width (for example while fonts load) also moves
    // the selected item, even when its own size and the rail stay unchanged.
    for (const item of rail.children) observer.observe(item, { box: "border-box" });
    return () => observer.disconnect();
  }, [rail, activeKey]);

  // A callback ref also handles rails mounted after loading or tab changes.
  return setRail;
}
