"use client";

import { useEffect } from "react";

/** Elements that rise into place (blur-to-sharp, staggered per parent) as they enter the viewport. */
const TARGETS = [
  ".landing-eyebrow",
  ".film-after h2",
  ".film-after .landing-section > div > p",
  ".questions .answers details",
  ".questions-copy > p",
  ".questions-copy > a",
].join(",");

const STAGGER_MS = 70;
const MAX_DELAY_MS = 280;

/**
 * Scroll reveals for the sections below the film. Uses one IntersectionObserver (no scroll
 * listener), animates only opacity/transform/filter via CSS (see `[data-reveal]` in marketing.css),
 * and does nothing under reduced motion, so content is never hidden by it.
 */
export function useScrollReveal(root: React.RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const host = root.current;
    if (!enabled || !host || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const nodes = Array.from(host.querySelectorAll<HTMLElement>(TARGETS));
    const seen = new Map<Element, number>();
    nodes.forEach((el) => {
      const index = seen.get(el.parentElement as Element) ?? 0;
      seen.set(el.parentElement as Element, index + 1);
      el.style.setProperty("--reveal-delay", `${Math.min(MAX_DELAY_MS, index * STAGGER_MS)}ms`);
      el.dataset.reveal = "pending";
    });

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.reveal = "in";
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.05 },
    );
    nodes.forEach((el) => io.observe(el));

    return () => {
      io.disconnect();
      nodes.forEach((el) => {
        delete el.dataset.reveal;
        el.style.removeProperty("--reveal-delay");
      });
    };
  }, [root, enabled]);
}
