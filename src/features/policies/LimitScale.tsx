import type { PolicyRules } from "./types";

/**
 * The three numbers on a policy drawn as one strip, so "what happens at 5.00 vs 30.00" is
 * visible without reading the table. It is NOT to scale and it only restates this policy's
 * fields; the backend evaluates every request.
 */
export function LimitScale({ rules }: { rules: PolicyRules }) {
  const parts = [
    { tone: "bg-ok-soft text-ok-ink", dot: "bg-ok", title: `Up to ${rules.approvalThreshold}`, note: "Below the review limit" },
    { tone: "bg-warn-soft text-warn-ink", dot: "bg-warn", title: `${rules.approvalThreshold} to ${rules.perTxMax}`, note: "Goes to a person" },
    { tone: "bg-bad-soft text-bad-ink", dot: "bg-bad", title: `Over ${rules.perTxMax}`, note: "Above the per-payment max" },
  ];
  return (
    <figure className="mt-4">
      <figcaption className="mb-2 text-xs font-semibold tracking-wide text-brand-muted uppercase">
        Where a single payment lands ({rules.asset})
      </figcaption>
      <ol className="grid grid-cols-3 gap-1 overflow-hidden rounded-2xl">
        {parts.map((part) => (
          <li key={part.title} className={`px-3 py-2.5 ${part.tone}`}>
            <p className="flex items-center gap-1.5 text-sm font-bold tabular-nums">
              <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${part.dot}`} />
              {part.title}
            </p>
            <p className="mt-0.5 text-xs">{part.note}</p>
          </li>
        ))}
      </ol>
      <p className="mt-1.5 text-xs text-brand-muted">Not to scale. Drawn from this policy&apos;s numbers; the backend decides.</p>
    </figure>
  );
}
