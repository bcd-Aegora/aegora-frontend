import { inOut, scaleQuad, segment, type Point, type Quad } from "./quad";

/**
 * Pure scroll-progress maths for the pinned portal (M3). Everything here is a function of the
 * scrubbed progress `p` (0..1 across the pin) so it can be unit-tested and shared by the Portal
 * rAF layers and the Page's DOM writers.
 *
 *   dolly   camera pushes in `DOLLY` (18%) over the whole pin
 *   turn    0..0.45  the frame swings through a yaw and settles flat to the viewer
 *   grow    0.5..0.82, cubed  the flat frame scales up until it covers the viewport
 */

export const DOLLY = 0.18;
export const TURN_RANGE = [0, 0.45] as const;
export const GROW_RANGE = [0.5, 0.82] as const;

/** Rim fades in over the first scroll so, at p = 0, the photo's own glass frame is what you see. */
export const RIM_RANGE = [0, 0.12] as const;
/** Pearl fill inside the grown portal; it is what Ready fades in over. */
export const FILL_RANGE = [0.55, 0.8] as const;
/** Frame light + still Aeri follow the portal, then fade before they become a giant smear. */
export const LIGHT_FADE_RANGE = [0.5, 0.78] as const;

/** Hero copy rises and fades while the frame turns. */
export const HERO_RISE_RANGE = [0, 0.45] as const;
export const HERO_RISE_PERCENT = 16;
export const HERO_FADE_RANGE = [0.1, 0.4] as const;

/** Ready (screen 2) fades in once the portal has (nearly) filled the viewport. */
export const READY_FADE_RANGE = [0.78, 0.88] as const;

/** M4 hooks (Task 8): play at/after READY_PLAY_AT, reverse below READY_REVERSE_AT (hysteresis). */
export const READY_PLAY_AT = 0.8;
export const READY_REVERSE_AT = 0.74;
/** Nav flips to the dark theme at/after this progress. */
export const NAV_DARK_AT = 0.76;

/** Max yaw (radians) of the turn swing, and the virtual camera distance in plane half-heights. */
const YAW_MAX = 0.28;
const CAMERA_DISTANCE = 2.6;
/** Extra scale so the grown portal overshoots the viewport edges. */
const COVER_MARGIN = 1.08;

const seg = (p: number, [from, to]: readonly [number, number]) => segment(p, from, to);

export type ScrollFrame = {
  dolly: number;
  /** 0..1 eased turn progress. */
  turn: number;
  /** 0..1 cubed grow progress. */
  grow: number;
  rim: number;
  fill: number;
  light: number;
};

export function scrollFrame(p: number): ScrollFrame {
  const g = seg(p, GROW_RANGE);
  return {
    dolly: 1 + DOLLY * inOut(Math.min(1, Math.max(0, p))),
    turn: inOut(seg(p, TURN_RANGE)),
    grow: g * g * g,
    rim: seg(p, RIM_RANGE),
    fill: seg(p, FILL_RANGE),
    light: 1 - seg(p, LIGHT_FADE_RANGE),
  };
}

export type HeroFrame = { yPercent: number; opacity: number };

export function heroFrame(p: number): HeroFrame {
  return {
    yPercent: -HERO_RISE_PERCENT * inOut(seg(p, HERO_RISE_RANGE)),
    opacity: 1 - seg(p, HERO_FADE_RANGE),
  };
}

export const readyOpacity = (p: number) => seg(p, READY_FADE_RANGE);

/** Cinema bars close in as the verdict lands, hold through the turn, and clear before the grow. */
export const LETTERBOX_IN_RANGE = [0.22, 0.4] as const;
export const LETTERBOX_OUT_RANGE = [0.5, 0.62] as const;
export const letterbox = (p: number) => seg(p, LETTERBOX_IN_RANGE) * (1 - seg(p, LETTERBOX_OUT_RANGE));

/** Reduced motion: plain crossfade, no portal zoom, no rise. */
export const REDUCED_HERO_FADE_RANGE = [0.3, 0.6] as const;
export const REDUCED_READY_FADE_RANGE = [0.4, 0.7] as const;
export const reducedHeroOpacity = (p: number) => 1 - seg(p, REDUCED_HERO_FADE_RANGE);
export const reducedReadyOpacity = (p: number) => seg(p, REDUCED_READY_FADE_RANGE);

/** Hysteresis for the M4 play/reverse hooks. Returns the next "ready is showing" flag. */
export function nextReadyShown(shown: boolean, p: number): boolean {
  if (!shown && p >= READY_PLAY_AT) return true;
  if (shown && p < READY_REVERSE_AT) return false;
  return shown;
}

export const isNavDark = (p: number) => p >= NAV_DARK_AT;

function center(q: Quad): Point {
  return {
    x: (q[0].x + q[1].x + q[2].x + q[3].x) / 4,
    y: (q[0].y + q[1].y + q[2].y + q[3].y) / 4,
  };
}

/** Upright rectangle with the quad's centre and mean width/height (no-op for a rectangle). */
export function rectifyQuad(q: Quad): Quad {
  const c = center(q);
  const halfW = (Math.abs(q[1].x - q[0].x) + Math.abs(q[2].x - q[3].x)) / 4;
  const halfH = (Math.abs(q[3].y - q[0].y) + Math.abs(q[2].y - q[1].y)) / 4;
  return [
    { x: c.x - halfW, y: c.y - halfH },
    { x: c.x + halfW, y: c.y - halfH },
    { x: c.x + halfW, y: c.y + halfH },
    { x: c.x - halfW, y: c.y + halfH },
  ];
}

/**
 * Swings an (upright, rectangular) quad about its vertical axis with a simple perspective
 * projection. `yaw = 0` returns the quad unchanged.
 */
export function yawQuad(q: Quad, yaw: number): Quad {
  const c = center(q);
  const halfH = Math.abs(q[3].y - q[0].y) / 2 || 1;
  const d = CAMERA_DISTANCE * halfH;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  return q.map((pt) => {
    const x = pt.x - c.x;
    const y = pt.y - c.y;
    const z = x * sin;
    const f = d / (d - z);
    return { x: c.x + x * cos * f, y: c.y + y * f };
  }) as Quad;
}

export type PortalViewport = {
  /** Photo box layout size (px, before the dolly/intro transform). */
  boxW: number;
  boxH: number;
  /** Viewport (media/over layer) layout size in px. */
  vw: number;
  vh: number;
  /** How far the photo box is pushed below viewport centre (px) to keep the mirror clear of the header. */
  drop?: number;
};

/**
 * Glass-opening quad in photo-box space for the current scroll frame, starting from the at-rest
 * (or intro-folded) quad. Media's light plane and Over's rim both use this, so they stay glued.
 *
 *   1. turn: move to the box centre and swing through a yaw (zero again once turn = 1)
 *   2. grow: scale about the box centre (= viewport centre) until it overshoots the viewport
 */
export function portalQuadAt(rest: Quad, view: PortalViewport, frame: ScrollFrame): Quad {
  const boxCenter: Point = { x: view.boxW / 2, y: view.boxH / 2 };

  // 1. turn: the pane is photographed in slight perspective (a trapezoid), so it also eases to a
  // flat rectangle of the same centre and mean size. A tilted quad scaled up would leave the
  // viewport corners uncovered; a rectangle fills them.
  const rc = center(rest);
  const flat = rectifyQuad(rest);
  const dx = (boxCenter.x - rc.x) * frame.turn;
  const dy = (boxCenter.y - rc.y) * frame.turn;
  // Cubed so the plane hugs the photographed pane for most of the turn (no double pane) and only
  // squares up as it settles.
  const flatten = frame.turn * frame.turn * frame.turn;
  const moved = rest.map((pt, i) => ({
    x: pt.x + (flat[i].x - pt.x) * flatten + dx,
    y: pt.y + (flat[i].y - pt.y) * flatten + dy,
  })) as Quad;
  const yaw = YAW_MAX * Math.sin(Math.PI * frame.turn);
  const turned = yaw === 0 ? moved : yawQuad(moved, yaw);

  // 2. grow
  if (frame.grow <= 0) return turned;
  const halfW = Math.abs(flat[1].x - flat[0].x) / 2;
  const halfH = Math.abs(flat[3].y - flat[0].y) / 2;
  if (halfW === 0 || halfH === 0) return turned;
  // The box (and so the portal) is scaled by `dolly` about the viewport centre.
  const cover =
    Math.max(
      view.vw / frame.dolly / (2 * halfW),
      (view.vh + 2 * (view.drop ?? 0)) / frame.dolly / (2 * halfH),
    ) *
    COVER_MARGIN;
  return scaleQuad(turned, boxCenter, 1 + (cover - 1) * frame.grow);
}
