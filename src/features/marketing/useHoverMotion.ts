"use client";

import { useEffect } from "react";

/**
 * Hover physics for the landing page, written straight to the DOM so mouse movement never
 * re-renders React. Mouse and trackpad only; touch and reduced motion keep plain cards.
 *
 * Elements marked `data-tilt` tilt in 3D toward the cursor and catch a moving highlight.
 * Buttons and links deliberately do not move: a target that drifts away from the cursor is
 * harder to hit, so they only get a small hover lift from CSS.
 */
export function useHoverMotion(root: React.RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const host = root.current;
    if (!enabled || !host) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const reset = (el: HTMLElement) => {
      delete el.dataset.tilting;
      el.style.removeProperty("--rx");
      el.style.removeProperty("--ry");
    };

    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const card = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-tilt]");
      host.querySelectorAll<HTMLElement>("[data-tilt][data-tilting]").forEach((el) => {
        if (el !== card) reset(el);
      });
      if (!card) return;
      const box = card.getBoundingClientRect();
      const px = (event.clientX - box.left) / box.width;
      const py = (event.clientY - box.top) / box.height;
      card.dataset.tilting = "true";
      card.style.setProperty("--rx", `${((0.5 - py) * 9).toFixed(2)}deg`);
      card.style.setProperty("--ry", `${((px - 0.5) * 11).toFixed(2)}deg`);
      card.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
      card.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
    };

    const leave = () => host.querySelectorAll<HTMLElement>("[data-tilt]").forEach(reset);

    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      host.querySelectorAll<HTMLElement>("[data-tilt]").forEach(reset);
    };
  }, [root, enabled]);
}
