/** Flat brand tints that tell similarly named things apart. Decoration only: never a status. */
export const TINTS = ["lilac", "cyan", "periwinkle", "ice"] as const;

export type Tint = (typeof TINTS)[number];

/** Stable per id, so something keeps its colour across views, pages and reloads. */
export function tintFor(id: string): Tint {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return TINTS[hash % TINTS.length];
}
