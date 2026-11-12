/** Hero still pixel size (public/portal/hero-rails.webp). */
export const HERO_SIZE = { w: 1600, h: 899 } as const;

/** Asset URLs served from /public. */
export const HERO_SRC = '/portal/hero-rails.webp';
export const AERI_STILL_SRC = '/portal/aeri-still.webp';

/**
 * Inner glass face corners in hero image pixels: TL, TR, BR, BL.
 * The monolith is seen almost head-on with a slight perspective, so the quad is a mild trapezoid.
 * Measured from the edge transitions in hero-rails.webp; quadToMatrix3d maps the plane onto any
 * convex quad, and the scroll turn rectifies it flat.
 */
export const CARD_CORNERS: [number, number][] = [
  [687, 135], // TL
  [914, 177], // TR
  [914, 643], // BR
  [687, 662], // BL
];

/**
 * Payment-rail centrelines in hero image pixels (outer edge -> glass edge), traced from the light
 * ribbons in hero-rails.webp. Light pulses travel along these toward the gate on scroll.
 */
export const RAIL_PATHS = [
  "M -30 668 C 250 655 520 600 686 470",
  "M 1630 652 C 1350 645 1090 590 915 470",
] as const;

/** Average corner Y as a fraction of image height. */
export const CARD_CENTER_Y =
  CARD_CORNERS.reduce((sum, [, y]) => sum + y, 0) / CARD_CORNERS.length / HERO_SIZE.h;
