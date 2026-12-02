"use client";

export type FilterOption<T extends string> = { value: T; label: string; count?: number };

type Props<T extends string> = {
  label: string;
  options: readonly FilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
};

/** Single-select filter pills. Pressed state is announced, not just colored. */
export function FilterChips<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={selected}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm transition md:min-h-10 ${
              selected
                ? "ui-selected-fill border-transparent bg-[var(--brand-fill)] font-semibold text-[var(--brand-on-fill)]"
                : "glass border-transparent text-brand-indigo hover:brightness-[1.02]"
            }`}
          >
            {option.label}
            {option.count !== undefined ? (
              <span
                className={`rounded-full px-1.5 text-xs font-semibold tabular-nums ${
                  selected ? "bg-[color-mix(in_srgb,var(--brand-on-fill)_18%,transparent)]" : "bg-brand-ice"
                }`}
              >
                {option.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
