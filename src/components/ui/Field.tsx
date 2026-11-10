"use client";

import { useId, type InputHTMLAttributes } from "react";

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string | null;
};

/** Labelled input with hint + error wired through aria. */
export function Field({ label, hint, error, className = "", ...props }: FieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ");
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={`ui-field min-h-11 w-full rounded-xl border border-white/80 bg-white/70 px-3.5 shadow-[inset_0_1px_2px_#192b7810] text-base text-ink outline-none transition focus:border-brand-indigo focus:shadow-[0_0_0_3px_#5267ba24] aria-[invalid=true]:border-bad sm:text-sm ${className}`.trim()}
        {...props}
      />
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
