"use client";

import { useEffect, useState } from "react";

/**
 * Identifier the person may need outside this screen (support, audit).
 * The value stays selectable if the clipboard is blocked.
 */
export function CopyText({ value, name }: { value: string; name: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 1600);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-0.5">
      <code className="min-w-0 font-mono text-[0.8125rem] break-all text-ink">{value}</code>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setState("copied");
          } catch {
            setState("failed");
          }
        }}
        aria-label={state === "copied" ? `${name} copied` : `Copy ${name}`}
        className="inline-flex min-h-11 items-center rounded-lg px-2.5 text-sm font-semibold text-brand-indigo transition duration-150 hover:bg-brand-ice"
      >
        {state === "copied" ? "Copied" : "Copy"}
      </button>
      <span role="status" className="sr-only">
        {state === "copied" ? `${name} copied` : state === "failed" ? `Could not copy ${name}` : ""}
      </span>
      {state === "failed" ? (
        <span className="basis-full text-sm text-bad-ink">Could not copy. Select the ID and copy it.</span>
      ) : null}
    </span>
  );
}
