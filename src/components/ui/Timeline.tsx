import type { ReactNode } from "react";

export type TimelineState = "done" | "pending" | "skipped" | "failed" | "unknown";

export type TimelineStep = {
  id: string;
  title: string;
  state: TimelineState;
  detail?: ReactNode;
};

const MARK: Record<TimelineState, { dot: string; label: string }> = {
  done: { dot: "border-transparent bg-ok text-white", label: "Done" },
  pending: { dot: "border-transparent bg-warn-soft text-warn-ink", label: "Waiting" },
  skipped: { dot: "border-transparent bg-brand-ice text-brand-muted", label: "Not reached" },
  failed: { dot: "border-transparent bg-bad text-white", label: "Stopped" },
  unknown: { dot: "border-transparent bg-brand-ice text-brand-muted", label: "Unknown" },
};

const GLYPH: Record<TimelineState, string> = { done: "✓", pending: "…", skipped: "–", failed: "✕", unknown: "?" };

/** Ordered evidence trail. State is a glyph + sr-only word, never color alone. */
export function Timeline({ steps, label }: { steps: readonly TimelineStep[]; label: string }) {
  return (
    <ol aria-label={label} className="relative grid gap-0">
      {steps.map((step, index) => (
        <li key={step.id} className="relative flex gap-3 pb-5 last:pb-0">
          {index < steps.length - 1 ? (
            <span
              aria-hidden="true"
              className="absolute top-6 bottom-0 left-[0.8rem] w-px bg-brand-indigo/15"
            />
          ) : null}
          <span
            aria-hidden="true"
            className={`z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full border text-xs font-bold ${MARK[step.state].dot}`}
          >
            {GLYPH[step.state]}
          </span>
          <div className="min-w-0 flex-1">
            <p className={`text-sm font-semibold ${step.state === "skipped" ? "text-brand-muted" : ""}`}>
              {step.title}
              <span className="sr-only"> — {MARK[step.state].label}</span>
            </p>
            {step.detail ? <div className="mt-0.5 text-sm text-brand-muted">{step.detail}</div> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
