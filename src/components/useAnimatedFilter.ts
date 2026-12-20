"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { usePortfolio } from "./PortfolioProvider";

function visibleCards(grid: HTMLElement) {
  const cards = new Map<Element, DOMRect>();
  for (const card of grid.children) {
    const rect = card.getBoundingClientRect();
    if (rect.bottom > 0 && rect.top < window.innerHeight) cards.set(card, rect);
    if (rect.top > window.innerHeight) break;
  }
  return cards;
}

export function useAnimatedFilter<T extends string>(initial: T) {
  const [value, setValue] = useState(initial);
  const gridRef = useRef<HTMLDivElement>(null);
  const before = useRef<Map<Element, DOMRect> | null>(null);
  const { reducedMotion } = usePortfolio();

  function select(next: T) {
    if (next === value) return;
    if (gridRef.current && !reducedMotion && typeof Element.prototype.animate === "function" &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      before.current = visibleCards(gridRef.current);
    }
    setValue(next);
  }

  // Measure only at filter changes. Individual transforms leave pointer tilt intact.
  useLayoutEffect(() => {
    const previous = before.current;
    before.current = null;
    if (!previous || !gridRef.current || reducedMotion) return;
    const animations: Animation[] = [];
    for (const [card, rect] of visibleCards(gridRef.current)) {
      const old = previous.get(card);
      if (old && old.left === rect.left && old.top === rect.top) continue;
      const from = old
        ? { translate: `${old.left - rect.left}px ${old.top - rect.top}px` }
        : { translate: "0 16px", scale: ".975", opacity: .25, rotate: "x 5deg" };
      animations.push(card.animate([from, { translate: "0 0", scale: "1", opacity: 1, rotate: "x 0deg" }], {
        duration: 380,
        delay: old ? 0 : Math.min(animations.length * 34, 100),
        easing: "cubic-bezier(.2,.8,.25,1)",
        fill: "backwards",
      }));
    }
    return () => animations.forEach(animation => animation.cancel());
  }, [value, reducedMotion]);

  return [value, select, gridRef] as const;
}
