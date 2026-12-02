"use client";

import { useId, type SelectHTMLAttributes } from "react";

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  hint?: string;
  error?: string | null;
  /** "soft" sits on tinted console surfaces; "outlined" matches bordered form fields. */
  appearance?: "soft" | "outlined";
  /** Keep the label for screen readers only (compact toolbar / row controls). */
  hideLabel?: boolean;
};

const APPEARANCE = {
  soft: "min-h-11 border-transparent bg-[color-mix(in_srgb,var(--surface)_70%,transparent)] px-3.5 shadow-[inset_0_1px_2px_#192b7810] focus:border-transparent focus:shadow-[0_0_0_3px_#5267ba24] sm:text-sm",
  outlined:
    "min-h-11 border-[var(--field-border)] bg-[var(--surface)] px-3.5 caret-brand-indigo hover:border-brand-indigo focus:border-brand-indigo focus:shadow-[0_0_0_3px_#5267ba33] aria-[invalid=true]:border-bad-ink disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm",
} as const;

/**
 * Labelled native select. Shares Field appearance + aria wiring so every form dropdown
 * uses one control — do not hand-roll `<select>` in features.
 */
export function SelectField({
  label,
  hint,
  error,
  appearance = "soft",
  hideLabel = false,
  className = "",
  id: idProp,
  "aria-describedby": extraDescribedBy,
  children,
  ...props
}: SelectFieldProps) {
  const reactId = useId();
  const id = idProp ?? reactId;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [error ? errorId : null, hint ? hintId : null, extraDescribedBy]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={hideLabel ? "min-w-0" : "grid gap-1.5"}>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "text-sm font-semibold text-ink"}>
        {label}
      </label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={`ui-field w-full rounded-xl border text-base text-ink outline-none transition ${APPEARANCE[appearance]} ${className}`.trim()}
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
