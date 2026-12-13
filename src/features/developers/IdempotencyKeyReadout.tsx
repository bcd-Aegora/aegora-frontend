"use client";

import { useId } from "react";
import { Button } from "@/components/ui";
import { LockIcon, RegenerateIcon } from "@/components/ui/icons";

/**
 * The generated idempotency key. It is shown as plain text, not an input, so it does not look like
 * something to type in. "Regenerate" is the only way to change it.
 */
export function IdempotencyKeyReadout({
  value,
  onNewKey,
  disabled,
}: {
  value: string;
  onNewKey: () => void;
  disabled: boolean;
}) {
  const labelId = useId();
  const hintId = useId();
  return (
    <div role="group" aria-labelledby={labelId} aria-describedby={hintId} className="grid gap-1.5">
      <div className="flex min-h-5 flex-wrap items-center gap-2">
        <p id={labelId} className="text-sm font-semibold text-ink">
          Idempotency key
        </p>
        <span className="inline-flex items-center gap-1 rounded-full bg-brand-ice px-2 py-0.5 text-xs font-semibold text-brand-indigo">
          <LockIcon />
          Auto-generated
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border border-dashed border-[var(--field-border)] py-1.5 pr-1.5 pl-3.5">
        <code className="min-w-0 cursor-default font-mono text-[0.8125rem] break-all text-brand-muted">
          {value || "Generating…"}
        </code>
        <Button variant="secondary" onClick={onNewKey} disabled={disabled}>
          <RegenerateIcon />
          Regenerate
        </Button>
      </div>
      <p id={hintId} className="text-xs text-brand-muted">
        Nothing to type or click. A new key is made after each send that gets a clear answer, and Regenerate makes one now.
      </p>
    </div>
  );
}
