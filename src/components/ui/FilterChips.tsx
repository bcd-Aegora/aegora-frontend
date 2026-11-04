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
                ? "border-brand-indigo bg-brand-indigo font-semibold text-white shadow-[0_6px_14px_-6px_#192b7866]"
                : "glass text-brand-indigo hover:brightness-105"
            }`}
          >
            {option.label}
            {option.count !== undefined ? (
              <span
                className={`rounded-full px-1.5 text-xs font-semibold tabular-nums ${
                  selected ? "bg-white/20" : "bg-brand-ice"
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
