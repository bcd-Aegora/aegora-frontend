"use client";

import { useEffect, useState } from "react";

/** The agent ID is how support and the audit trail refer to it, so make it one tap to copy. */
export function CopyId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(id);
          setCopied(true);
        } catch {
          // Clipboard can be blocked (permissions, insecure origin). The ID stays selectable text.
        }
      }}
      aria-label={`Copy agent ID ${id}`}
      className="group inline-flex min-h-7 max-w-full items-center gap-1.5 rounded-md px-1.5 py-0.5 font-mono text-xs text-brand-muted transition hover:bg-brand-ice hover:text-brand-indigo"
    >
      <span className="truncate">{id}</span>
      <span aria-hidden="true" className="shrink-0 text-[0.7rem] font-sans font-semibold">
        {copied ? "Copied" : "Copy"}
      </span>
      <span role="status" className="sr-only">
        {copied ? "Agent ID copied" : ""}
      </span>
    </button>
  );
}
