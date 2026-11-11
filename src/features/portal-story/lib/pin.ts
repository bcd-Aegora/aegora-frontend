/** Portal pin length in viewport heights (scrub), then curtain hold while the film rises. */
export const PIN_VIEWPORTS = 1.15;
export const CURTAIN_VIEWPORTS = 1;

/** Slightly shorter on narrow screens so the handoff does not feel endless. */
export function portalPinMetrics(
  viewportHeight = typeof window !== "undefined" ? window.innerHeight : 800,
  narrow =
    typeof window !== "undefined"
      ? window.matchMedia("(max-width: 760px)").matches
      : false,
) {
  const pin = narrow ? 0.95 : PIN_VIEWPORTS;
  const curtain = narrow ? 0.85 : CURTAIN_VIEWPORTS;
  return {
    pin,
    curtain,
    /** Scroll distance (px) from rest until the portal pin fully releases into the film. */
    distancePx: viewportHeight * (pin + curtain),
  };
}

/**
 * In-page navigation on the combined home. Hash jumps alone fight ScrollTrigger's pin;
 * this scrolls past the pin when needed, then to the target.
 */
export function scrollHomeTo(id: string) {
  if (typeof window === "undefined") return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const behavior: ScrollBehavior = reduced ? "auto" : "smooth";
  const { distancePx } = portalPinMetrics();

  if (id === "marketing" || id === "enter") {
    window.scrollTo({ top: distancePx, behavior });
    return;
  }

  const el = document.getElementById(id);
  if (!el) return;

  const headerOffset = 72;
  const target = window.scrollY + el.getBoundingClientRect().top - headerOffset;
  window.scrollTo({ top: Math.max(distancePx * 0.85, target), behavior });
}
