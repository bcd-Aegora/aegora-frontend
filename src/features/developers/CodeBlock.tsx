"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";

type CopyState = "idle" | "copied" | "failed";

/** Monospace block with a copy control. The code stays selectable if the clipboard is blocked. */
export function CodeBlock({ label, code }: { label: string; code: string }) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  async function copy() {
    let next: CopyState = "failed";
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(code);
        next = "copied";
      }
    } catch {
      next = "failed";
    }
    setState(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2000);
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-ink">{label}</p>
        <div className="flex items-center gap-2">
          <span role="status" className="text-xs text-brand-muted">
            {state === "copied" ? "Copied" : state === "failed" ? "Could not copy" : ""}
          </span>
          <Button variant="secondary" onClick={copy} aria-label={`Copy ${label} snippet`}>
            Copy
          </Button>
        </div>
      </div>
      <pre className="overflow-x-auto rounded-xl border border-ink/10 bg-white p-3.5 text-xs leading-relaxed">
        <code className="font-mono text-ink">{code}</code>
      </pre>
    </div>
  );
}
