"use client";

import { useId, type ComponentPropsWithRef, type ReactNode } from "react";

type FieldProps = ComponentPropsWithRef<"input"> & {
  label: string;
  hint?: string;
  error?: string | null;
  /** "soft" sits on tinted console surfaces; "outlined" is a taller bordered input for white pages. */
  appearance?: "soft" | "outlined";
  /** Quiet glyph before the value (auth forms). */
  leading?: ReactNode;
  /** A control inside the right edge of the input, such as "Show password". */
  trailing?: ReactNode;
  /** Sits opposite the label (e.g. “Forgot password?”). */
  labelAction?: ReactNode;
};

const APPEARANCE = {
  soft: "min-h-11 border-transparent bg-[color-mix(in_srgb,var(--surface)_70%,transparent)] px-3.5 shadow-[inset_0_1px_2px_#192b7810] focus:border-transparent focus:shadow-[0_0_0_3px_#5267ba24] sm:text-sm",
  outlined:
    "min-h-12 border-[var(--field-border)] bg-[var(--surface)] px-4 caret-brand-indigo placeholder:text-brand-muted hover:border-brand-indigo focus:border-brand-indigo focus:shadow-[0_0_0_3px_#5267ba33] aria-[invalid=true]:border-bad-ink read-only:bg-brand-pearl",
} as const;

/** Labelled input with hint + error wired through aria. */
export function Field({
  label,
  hint,
  error,
  appearance = "soft",
  leading,
  trailing,
  labelAction,
  className = "",
  "aria-describedby": extraDescribedBy,
  ...props
}: FieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [error ? errorId : null, hint ? hintId : null, extraDescribedBy]
    .filter(Boolean)
    .join(" ");
  const leadingPad = leading ? " pl-11" : "";
  return (
    <div className="grid gap-1.5">
      <div className="flex min-h-5 items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold text-ink">
          {label}
        </label>
        {labelAction ? <div className="shrink-0">{labelAction}</div> : null}
      </div>
      <div className="relative">
        {leading ? (
          <span className="pointer-events-none absolute inset-y-0 left-3.5 z-[1] flex items-center text-brand-muted">
            {leading}
          </span>
        ) : null}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={`ui-field w-full rounded-xl border text-base text-ink outline-none transition ${APPEARANCE[appearance]}${leadingPad} ${className}`.trim()}
          {...props}
        />
        {trailing ? <div className="absolute inset-y-0 right-1.5 flex items-center">{trailing}</div> : null}
      </div>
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
