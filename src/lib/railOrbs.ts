/** Life-cycles per unit of phase: one orb crosses the gate roughly every 18s at rest. */
export const ORB_SPEED = 0.35;

/**
 * The product story, told in light. Each orb is an agent payment reaching the policy gate:
 * Allow passes straight through, Review pauses for a person and then continues, Block dissolves
 * at the glass. Decorative only: real decisions come from the backend.
 */
export const ORB_OUTCOMES = ["allow", "review", "block", "allow", "review", "allow"] as const;
export type OrbOutcome = (typeof ORB_OUTCOMES)[number];


/** Words that tag each moment at the gate, so the outcome never rests on colour alone. */
export type OrbLabel = "Allowed" | "In review" | "Approved" | "Blocked";

export type OrbPose = {
  leg: "in" | "out";
  t: number;
  r: number;
  opacity: number;
  look: OrbOutcome;
  /** Caption shown beside the orb while it is at the gate, and how visible it is (0..1). */
  label: OrbLabel | null;
  tag: number;
};

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Pose of an orb at cycle position f (0..1): inbound to the gate, then its outcome. */
export function orbPose(outcome: OrbOutcome, f: number): OrbPose {
  const arrive = outcome === "review" ? 0.5 : 0.55;
  if (f < arrive) {
    const t = f / arrive;
    const fade = Math.min(1, t * 6);
    return { leg: "in", t, r: 8 + 6 * t, opacity: fade, look: outcome, label: null, tag: 0 };
  }
  const after = (f - arrive) / (1 - arrive);
  if (outcome === "allow") {
    return {
      leg: "out",
      t: after,
      r: 14 - 6 * after,
      opacity: 1 - Math.max(0, after - 0.6) / 0.4,
      look: "allow",
      label: "Allowed",
      tag: Math.min(1, after * 6) * (1 - clamp01((after - 0.35) / 0.3)),
    };
  }
  if (outcome === "review") {
    // Hold at the gate (amber, breathing) while a person decides, then release outward in cyan.
    if (after < 0.6) {
      const hold = after / 0.6;
      return { leg: "in", t: 1, r: 14 + 3 * Math.sin(hold * Math.PI * 4), opacity: 1, look: "review", label: "In review", tag: Math.min(1, hold * 6) };
    }
    const out = (after - 0.6) / 0.4;
    return {
      leg: "out",
      t: out,
      r: 14 - 6 * out,
      opacity: 1 - Math.max(0, out - 0.6) / 0.4,
      look: "allow",
      label: "Approved",
      tag: 1 - clamp01(out / 0.5),
    };
  }
  // block: swell and dissolve at the glass edge.
  return {
    leg: "in",
    t: 1,
    r: 14 + 26 * Math.min(1, after * 1.6),
    opacity: Math.max(0, 1 - after * 1.6),
    look: "block",
    label: "Blocked",
    tag: Math.min(1, after * 8) * (1 - clamp01((after - 0.45) / 0.3)),
  };
}


/** Line-drawn glyphs for the verdict seals, centred on 0,0 in a ~26px circle. */
export const SEAL_GLYPH: Record<OrbOutcome, string> = {
  allow: "M -4.5 0.5 L -1.5 4 L 5 -4",
  review: "M -3 -4.5 V 4.5 M 3 -4.5 V 4.5",
  block: "M -4 -4 L 4 4 M 4 -4 L -4 4",
};

/** Which seal look a caption uses: an approved release reads as a pass, like Allowed. */
export function labelLook(label: OrbLabel | null): OrbOutcome {
  if (label === "In review") return "review";
  if (label === "Blocked") return "block";
  return "allow";
}

/**
 * How far each part of a verdict seal has drawn in, from the caption's visibility (0..1): the ring
 * draws first, then the glyph inside it, then the word resolves from wide tracking to its rest.
 */
export function sealStage(tag: number) {
  return {
    ring: clamp01(tag * 1.5),
    glyph: clamp01((tag - 0.2) * 1.8),
    text: clamp01((tag - 0.35) * 1.7),
    spacing: 0.44 - 0.22 * clamp01(tag * 1.3),
  };
}
