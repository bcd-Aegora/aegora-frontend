export type NavKey = "ArrowDown" | "ArrowUp" | "Home" | "End";

/** Next highlighted index for a menu of `count` items. `current` is -1 when nothing is highlighted. */
export function moveIndex(current: number, key: NavKey, count: number): number {
  if (count <= 0) return -1;
  switch (key) {
    case "ArrowDown":
      return current < 0 ? 0 : (current + 1) % count;
    case "ArrowUp":
      return current <= 0 ? count - 1 : current - 1;
    case "Home":
      return 0;
    case "End":
      return count - 1;
  }
}

/**
 * Type-ahead: the first label starting with what was typed, or -1.
 * One repeated letter cycles forward through matches; a longer prefix can stay on the current item.
 */
export function typeaheadIndex(labels: readonly string[], typed: string, from: number): number {
  const needle = typed.toLowerCase();
  if (needle === "" || labels.length === 0) return -1;
  const start = needle.length === 1 ? from + 1 : Math.max(from, 0);
  for (let step = 0; step < labels.length; step += 1) {
    const index = (start + step) % labels.length;
    if (labels[index].toLowerCase().startsWith(needle)) return index;
  }
  return -1;
}
