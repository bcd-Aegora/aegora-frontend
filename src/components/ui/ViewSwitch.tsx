"use client";

import type { ReactNode } from "react";

type Option<T extends string> = { value: T; label: string; icon: ReactNode };

type Props<T extends string> = {
  label: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

/** Picks how the same items are laid out. Icon and word together; the pressed state is announced. */
export function ViewSwitch<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <div role="group" aria-label={label} className="flex shrink-0 gap-1 rounded-full bg-brand-ice p-1">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition md:min-h-8 md:px-3.5 ${
              selected
                ? "ui-selected-fill bg-[var(--brand-fill)] text-[var(--brand-on-fill)]"
                : "text-brand-indigo hover:bg-[color-mix(in_srgb,var(--surface)_70%,transparent)]"
            }`}
          >
            {option.icon}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
