/** Hero still pixel size (public/portal/hero.jpg). */
export const HERO_SIZE = { w: 1280, h: 720 } as const;

/** Asset URLs served from /public. */
export const HERO_SRC = '/portal/hero.jpg';
export const AERI_STILL_SRC = '/portal/aeri-still.png';

/**
 * Inner glass opening corners in hero image pixels: TL, TR, BR, BL.
 * Measured from the bright frame edge transitions in hero.jpg
 * (inner edges ≈ x 538/741, y 116/613).
 */
export const CARD_CORNERS: [number, number][] = [
  [538, 116], // TL
  [741, 116], // TR
  [741, 613], // BR
  [538, 613], // BL
];

/** Average corner Y as a fraction of image height. */
export const CARD_CENTER_Y =
  CARD_CORNERS.reduce((sum, [, y]) => sum + y, 0) / CARD_CORNERS.length / HERO_SIZE.h;
