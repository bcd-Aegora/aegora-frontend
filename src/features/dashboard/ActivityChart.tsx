import Link from "@/components/ui/HardLink";
import type { Decision } from "@/lib/domain/decision";
import { DECISION_META } from "@/lib/domain/decision";
import { chartCeiling, formatTick } from "./chartScale";

export type ActivityPoint = {
  id: string;
  /** ISO timestamp. */
  at: string;
  amount: number;
  decision: Decision | null;
  label: string;
};

const FILL: Record<Decision | "UNKNOWN", string> = {
  ALLOW: "bg-ok",
  REVIEW: "bg-warn",
  BLOCK: "bg-bad",
  UNKNOWN: "bg-brand-muted",
};

const GLYPH: Record<Decision | "UNKNOWN", string> = {
  ALLOW: "M3.5 8.5l3 3 6-7",
  REVIEW: "M6 4v8M10 4v8",
  BLOCK: "M4.5 4.5l7 7M11.5 4.5l-7 7",
  UNKNOWN: "M6.2 6a1.8 1.8 0 1 1 2.6 1.6c-.6.4-.8.7-.8 1.4M8 11.5v.5",
};

const labelOf = (decision: Decision | null) => (decision ? DECISION_META[decision].label : "Decision not recorded");

const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-US", { timeZone: "UTC", hour: "2-digit", minute: "2-digit", hour12: false });

/**
 * One column per request, oldest to newest. Height is the amount, colour is the decision, and a
 * drawn mark under each bar repeats the decision so colour is never the only signal. All points
 * share one asset. Display only: the numbers come from the ledger, nothing here decides a payment.
 */
export function ActivityChart({ points, asset }: { points: readonly ActivityPoint[]; asset: string }) {
  const ceiling = chartCeiling(points.map((p) => p.amount));
  const from = hhmm(points[0].at);
  const to = hhmm(points[points.length - 1].at);
  const present = (["ALLOW", "REVIEW", "BLOCK"] as const).filter((d) => points.some((p) => p.decision === d));

  return (
    <div>
      <div className="flex gap-3">
        <div className="flex h-32 w-10 flex-col justify-between text-right text-[0.7rem] leading-none text-brand-muted tabular-nums" aria-hidden="true">
          <span>{formatTick(ceiling)}</span>
          <span>{formatTick(ceiling / 2)}</span>
          <span>0</span>
        </div>
        <ol
          className="relative flex h-32 min-w-0 flex-1 items-end gap-1 border-b border-ink/10 sm:gap-3"
          aria-label={`Today's ${points.length} ${points.length === 1 ? "entry" : "entries"} in ${asset}, oldest first`}
        >
          {[0.5, 1].map((line) => (
            <li
              key={line}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 border-t border-dashed border-ink/10"
              style={{ bottom: `${line * 100}%` }}
            />
          ))}
          {points.map((p) => (
            <li key={p.id} className="relative flex h-full min-w-0 flex-1 items-end justify-center">
              <Link
                href={`/transactions?tx=${p.id}`}
                title={`${p.label} · ${p.amount.toFixed(2)} ${asset} · ${labelOf(p.decision)}`}
                aria-label={`${hhmm(p.at)} UTC, ${p.label}, ${p.amount.toFixed(2)} ${asset}, ${labelOf(p.decision)}`}
                className="group flex h-full w-full max-w-10 items-end"
              >
                <span
                  className={`block w-full rounded-t-md transition duration-150 ease-[var(--ease)] group-hover:brightness-110 ${FILL[p.decision ?? "UNKNOWN"]}`}
                  style={{ height: `${Math.max((p.amount / ceiling) * 100, 3)}%` }}
                />
              </Link>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-2 flex gap-3">
        <span className="w-10 shrink-0" aria-hidden="true" />
        <ul className="flex min-w-0 flex-1 gap-1 sm:gap-3" aria-hidden="true">
          {points.map((p) => (
            <li key={p.id} className="flex min-w-0 flex-1 justify-center">
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-brand-muted" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={GLYPH[p.decision ?? "UNKNOWN"]} />
              </svg>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pl-[3.25rem] text-xs text-brand-muted">
        <span className="tabular-nums">{from === to ? `${from} UTC` : `${from} to ${to} UTC`}</span>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {present.map((d) => (
            <li key={d} className="flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-sm ${FILL[d]}`} aria-hidden="true" />
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={GLYPH[d]} />
              </svg>
              {DECISION_META[d].label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
