import { tintFor, type Tint } from "@/components/ui/monogramTint";

export const SHAPES = ["hex", "gem", "orb", "triangle", "rings", "star"] as const;

export type Shape = (typeof SHAPES)[number];
export type Emblem = { shape: Shape; tint: Tint };

/** Stable per id. Decoration only: an emblem never says anything about an agent's state or trust. */
export function emblemFor(id: string): Emblem {
  let hash = 7;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  // Spread neighbouring ids apart, and keep the shape independent of the tint.
  const mixed = Math.imul(hash, 2654435761) >>> 24;
  return { shape: SHAPES[mixed % SHAPES.length], tint: tintFor(id) };
}
