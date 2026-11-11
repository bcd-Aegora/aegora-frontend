/**
 * Pure idle-behavior layer for AERI: curves, a random scheduler and offset easing.
 * No three.js or DOM here so it can be unit tested; createAeriScene applies the result.
 *
 * Offset convention: y, rotX/rotY/rotZ and faceX are 0 when neutral; scaleX, scaleY and blink are
 * multipliers that are 1 when neutral. Every behavior starts and ends neutral.
 */
export type IdleKind = "hop" | "wiggle" | "tilt" | "spin" | "doubleBlink";

export type IdleOffsets = {
  y: number;
  scaleX: number;
  scaleY: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  faceX: number;
  blink: number;
};

export const NEUTRAL_OFFSETS: Readonly<IdleOffsets> = Object.freeze({
  y: 0,
  scaleX: 1,
  scaleY: 1,
  rotX: 0,
  rotY: 0,
  rotZ: 0,
  faceX: 0,
  blink: 1,
});

export const IDLE_KINDS: readonly IdleKind[] = ["hop", "wiggle", "tilt", "spin", "doubleBlink"];
export const IDLE_WAIT_MIN = 1.2;
export const IDLE_WAIT_MAX = 3.5;

const TAU = Math.PI * 2;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Smooth 0 -> 1 -> 0 bump over [start, start + length], zero everywhere else. */
const bump = (u: number, start: number, length: number) => Math.sin(Math.PI * clamp01((u - start) / length));
const blank = (): IdleOffsets => ({ ...NEUTRAL_OFFSETS });

const DURATIONS: Record<IdleKind, number> = {
  hop: 0.5,
  wiggle: 0.6,
  tilt: 0.8,
  spin: 0.9,
  doubleBlink: 0.4,
};

export function sampleBehavior(kind: IdleKind, u: number): IdleOffsets {
  const o = blank();
  switch (kind) {
    case "hop": {
      // Crouch (0-0.2), airborne (0.2-0.8), land and squash (0.8-1).
      const squash = bump(u, 0, 0.2) + bump(u, 0.8, 0.2);
      o.y = 0.14 * bump(u, 0.2, 0.6);
      o.scaleY = 1 - 0.06 * squash;
      o.scaleX = 1 + 0.03 * squash;
      break;
    }
    case "wiggle":
      o.rotZ = 0.12 * Math.sin(TAU * 3 * u) * (1 - u);
      break;
    case "tilt":
      o.rotZ = -0.12 * Math.sin(Math.PI * u);
      o.rotX = 0.05 * Math.sin(Math.PI * u);
      o.faceX = 0.06 * Math.sin(TAU * u);
      break;
    case "spin":
      o.rotY = TAU * (u * u * (3 - 2 * u));
      break;
    case "doubleBlink":
      o.blink = 1 - 0.92 * (bump(u, 0, 0.4) + bump(u, 0.5, 0.4));
      break;
  }
  return o;
}

export type IdleDirector = {
  /** Advance by `dt` seconds. Returns this frame's target offsets (neutral when idle/suppressed). */
  update(dt: number, intensity: number, suppressed: boolean): IdleOffsets;
  reset(): void;
  readonly kind: IdleKind | null;
};

export function createIdleDirector(random: () => number = Math.random): IdleDirector {
  const nextWait = () => IDLE_WAIT_MIN + random() * (IDLE_WAIT_MAX - IDLE_WAIT_MIN);
  let wait = nextWait(); // unscaled seconds; drained at `intensity` x real time
  let active: { kind: IdleKind; t: number } | null = null;
  let last: IdleKind | null = null;

  const pick = (): IdleKind => {
    const pool = IDLE_KINDS.filter((k) => k !== last);
    return pool[Math.floor(random() * pool.length)];
  };

  return {
    get kind() {
      return active?.kind ?? null;
    },
    reset() {
      if (active) {
        active = null;
        wait = nextWait();
      }
    },
    update(dt, intensity, suppressed) {
      if (intensity <= 0 || suppressed) {
        if (active) {
          active = null;
          wait = nextWait();
        }
        return blank();
      }
      if (!active) {
        wait -= dt * intensity;
        if (wait > 0) return blank();
        const kind = pick();
        active = { kind, t: 0 };
        last = kind;
      }
      active.t += dt;
      const u = active.t / DURATIONS[active.kind];
      if (u >= 1) {
        active = null;
        wait = nextWait();
        return blank();
      }
      return sampleBehavior(active.kind, u);
    },
  };
}

/** Wrap an angle difference into [-PI, PI] so rotations ease along the shortest path. */
const wrapPi = (a: number) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;

/** Ease `current` toward `target` in place; `k` is the 0..1 fraction to move this frame. */
export function easeOffsets(current: IdleOffsets, target: IdleOffsets, k: number): void {
  current.y += (target.y - current.y) * k;
  current.scaleX += (target.scaleX - current.scaleX) * k;
  current.scaleY += (target.scaleY - current.scaleY) * k;
  current.rotX += (target.rotX - current.rotX) * k;
  current.rotY += wrapPi(target.rotY - current.rotY) * k;
  current.rotZ += (target.rotZ - current.rotZ) * k;
  current.faceX += (target.faceX - current.faceX) * k;
  current.blink += (target.blink - current.blink) * k;
}
