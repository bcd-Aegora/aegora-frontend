"use client";

import { useId, type SelectHTMLAttributes } from "react";

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  hint?: string;
  error?: string | null;
};

/** Labelled native select. Shares the Field look and aria wiring so forms stay consistent. */
export function SelectField({ label, hint, error, className = "", children, ...props }: SelectFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ");
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={`ui-field min-h-11 w-full rounded-xl border border-transparent bg-[color-mix(in_srgb,var(--surface)_70%,transparent)] px-3 text-base text-ink outline-none transition focus:border-transparent  sm:text-sm ${className}`.trim()}
        {...props}
      >
        {children}
      </select>
      {hint ? (
        <p id={hintId} className="text-xs text-brand-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-xs font-semibold text-bad-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}
