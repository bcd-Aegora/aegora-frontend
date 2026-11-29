"use client";

export type FilterChip = { id: string; label: string };

type Props = {
  shown: number;
  total: number;
  /** Active filter chips shown between the count and clear. */
  chips?: readonly FilterChip[];
  onClear: () => void;
  clearLabel?: string;
};

/**
 * Result strip under list filters: "Showing X of Y", optional active chips, one-click clear.
 * Display only — clearing never changes backend authorization.
 */
export function FilterResultStrip({
  shown,
  total,
  chips = [],
  onClear,
  clearLabel = "Clear search and filters",
}: Props) {
  if (shown === total && chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-brand-muted">
      <span aria-hidden="true">
        Showing {shown} of {total}
      </span>
      {chips.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5" aria-label="Active filters">
          {chips.map((chip) => (
            <li
              key={chip.id}
              className="inline-flex items-center rounded-full bg-brand-ice px-2.5 py-0.5 text-xs font-semibold text-brand-indigo"
            >
              {chip.label}
            </li>
          ))}
        </ul>
      ) : null}
      <button
        type="button"
        onClick={onClear}
        className="font-semibold text-brand-indigo underline-offset-4 hover:underline"
      >
        {clearLabel}
      </button>
    </div>
  );
}
