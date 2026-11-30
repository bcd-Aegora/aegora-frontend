"use client";

import { useId, type ComponentPropsWithRef, type ReactNode } from "react";

type FieldProps = ComponentPropsWithRef<"input"> & {
  label: string;
  hint?: string;
  error?: string | null;
  /** "soft" sits on tinted console surfaces; "outlined" is a taller bordered input for white pages. */
  appearance?: "soft" | "outlined";
  /** A control inside the right edge of the input, such as "Show password". */
  trailing?: ReactNode;
};

const APPEARANCE = {
  soft: "min-h-11 border-transparent bg-white/70 px-3.5 shadow-[inset_0_1px_2px_#192b7810] focus:border-transparent focus:shadow-[0_0_0_3px_#5267ba24] sm:text-sm",
  outlined:
    "min-h-12 border-[#8390bd] bg-white px-4 caret-brand-indigo placeholder:text-brand-muted hover:border-brand-indigo focus:border-brand-indigo focus:shadow-[0_0_0_3px_#5267ba33] aria-[invalid=true]:border-bad-ink read-only:bg-brand-pearl",
} as const;

/** Labelled input with hint + error wired through aria. */
export function Field({
  label,
  hint,
  error,
  appearance = "soft",
  trailing,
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
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={`ui-field w-full rounded-xl border text-base text-ink outline-none transition ${APPEARANCE[appearance]} ${className}`.trim()}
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
