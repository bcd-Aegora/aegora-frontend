import type { DecisionLineStep, StepState } from "@/features/transactions/decisionLine";

const GLYPH: Record<StepState, string> = { done: "✓", pending: "…", skipped: "–", failed: "✕", unknown: "?" };
const WORD: Record<StepState, string> = {
  done: "Done",
  pending: "Waiting",
  skipped: "Not reached",
  failed: "Stopped",
  unknown: "Unknown",
};
const MARK: Record<StepState, string> = {
  done: "bg-ok-soft text-ok-ink",
  pending: "bg-warn-soft text-warn-ink",
  skipped: "bg-brand-ice text-brand-muted",
  failed: "bg-bad-soft text-bad-ink",
  unknown: "bg-brand-ice text-brand-muted",
};

/** How far a request got. An ordered list; state is a glyph plus a word, never colour alone. */
export function DecisionLine({ steps, label = "How far this request got" }: { steps: readonly DecisionLineStep[]; label?: string }) {
  return (
    <ol aria-label={label} className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs">
      {steps.map((step, index) => (
        <li key={step.id} className="flex items-center gap-1.5">
          {index > 0 ? <span aria-hidden="true" className="h-px w-2.5 bg-ink/15" /> : null}
          <span
            aria-hidden="true"
            className={`grid h-4 w-4 shrink-0 place-items-center rounded-full text-[0.65rem] font-bold ${MARK[step.state]}`}
          >
            {GLYPH[step.state]}
          </span>
          <span className={step.state === "skipped" || step.state === "unknown" ? "text-brand-muted" : "text-ink"}>
            {step.label}
            {step.note ? <span className="text-brand-muted"> · {step.note}</span> : null}
            {step.note ? null : <span className="sr-only"> ({WORD[step.state]})</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
