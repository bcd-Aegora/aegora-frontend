import Link from "next/link";
import type { Decision } from "@/lib/domain/decision";
import { DECISION_META } from "@/lib/domain/decision";

export type ActivityPoint = {
  id: string;
  /** ISO timestamp. */
  at: string;
  amount: number;
  decision: Decision | null;
  label: string;
};

const FILL: Record<Decision | "UNKNOWN", string> = {
  ALLOW: "bg-[linear-gradient(180deg,#4bb59f_0%,#127562_100%)]",
  REVIEW: "bg-[linear-gradient(180deg,#f3c658_0%,#c48a12_100%)]",
  BLOCK: "bg-[linear-gradient(180deg,#f0787c_0%,#d93f45_100%)]",
  UNKNOWN: "bg-brand-ice",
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
 * drawn mark under each bar repeats the decision so colour is never the only signal. Display only:
 * the numbers come from the ledger, nothing here decides a payment.
 */
export function ActivityChart({ points, asset }: { points: readonly ActivityPoint[]; asset: string }) {
  const max = Math.max(...points.map((p) => p.amount), 1);
  const first = points[0];
  const last = points[points.length - 1];

  return (
    <div>
      <div className="flex gap-3">
        <div className="flex h-44 w-8 flex-col justify-between pb-0.5 text-right text-[0.7rem] text-brand-muted tabular-nums" aria-hidden="true">
          <span>{max.toFixed(0)}</span>
          <span>{(max / 2).toFixed(0)}</span>
          <span>0</span>
        </div>
        <ol
          className="relative flex h-44 min-w-0 flex-1 items-end gap-2 border-b border-ink/5 sm:gap-3"
          aria-label={`Today's ${points.length} requests, oldest first`}
        >
          {[0.25, 0.5, 0.75].map((line) => (
            <li
              key={line}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 border-t border-dashed border-ink/5"
              style={{ bottom: `${line * 100}%` }}
            />
          ))}
          {points.map((p) => (
            <li key={p.id} className="relative flex h-full min-w-0 flex-1 items-end">
              <Link
                href={`/transactions?tx=${p.id}`}
                title={`${p.label} · ${p.amount.toFixed(2)} ${asset} · ${labelOf(p.decision)}`}
                aria-label={`${hhmm(p.at)} UTC, ${p.label}, ${p.amount.toFixed(2)} ${asset}, ${labelOf(p.decision)}`}
                className="group block w-full"
                style={{ height: `${Math.max((p.amount / max) * 100, 7)}%` }}
              >
                <span
                  className={`block h-full w-full rounded-t-xl shadow-[inset_0_1px_0_#ffffff80,0_8px_16px_-8px_#2a3a9a66] transition duration-300 ease-[var(--ease)] group-hover:-translate-y-1 group-hover:brightness-110 group-focus-visible:-translate-y-1 ${FILL[p.decision ?? "UNKNOWN"]}`}
                />
              </Link>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-2 flex gap-3">
        <span className="w-8 shrink-0" aria-hidden="true" />
        <ul className="flex min-w-0 flex-1 gap-2 sm:gap-3" aria-hidden="true">
          {points.map((p) => (
            <li key={p.id} className="flex flex-1 justify-center">
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-brand-muted" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={GLYPH[p.decision ?? "UNKNOWN"]} />
              </svg>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pl-11 text-xs text-brand-muted">
        <span className="tabular-nums">
          {hhmm(first.at)} to {hhmm(last.at)} UTC
        </span>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {(["ALLOW", "REVIEW", "BLOCK"] as const).map((d) => (
            <li key={d} className="flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-full ${FILL[d]}`} aria-hidden="true" />
              {DECISION_META[d].label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
