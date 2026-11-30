export type Page<T> = {
  items: T[];
  /** The page actually shown, which can differ from the one asked for. */
  page: number;
  pageCount: number;
  /** Position of the first and last row shown, counting from 1. Both are 0 for an empty list. */
  from: number;
  to: number;
  total: number;
};

/** One page of a list that is already filtered and sorted. A page out of range is brought back inside. */
export function paginate<T>(rows: readonly T[], page: number, size: number): Page<T> {
  const total = rows.length;
  const pageCount = Math.max(1, Math.ceil(total / size));
  const current = Math.min(pageCount, Math.max(1, Math.trunc(page) || 1));
  const start = (current - 1) * size;
  const items = rows.slice(start, start + size);
  return {
    items,
    page: current,
    pageCount,
    from: total === 0 ? 0 : start + 1,
    to: start + items.length,
    total,
  };
}

/** "1–12", or just "13" when the page holds a single row. */
export function rangeLabel({ from, to }: { from: number; to: number }): string {
  return from === to ? String(from) : `${from}–${to}`;
}

/** A page number, or a gap standing for the pages left out. The two gaps are named apart for list keys. */
export type PageSlot = number | "gap-start" | "gap-end";

/** Seven slots at most, always including the first, the last and the current page. */
export function pageSlots(page: number, pageCount: number): PageSlot[] {
  const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index);
  if (pageCount <= 7) return range(1, pageCount);
  if (page <= 4) return [...range(1, 5), "gap-end", pageCount];
  if (page >= pageCount - 3) return [1, "gap-start", ...range(pageCount - 4, pageCount)];
  return [1, "gap-start", page - 1, page, page + 1, "gap-end", pageCount];
}
