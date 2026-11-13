import type { CSSProperties, ReactNode } from "react";
import { CountUp } from "@/components/ui";
import { formatAmount, formatUtc } from "@/lib/format";
import { ExpiryCountdown } from "./ExpiryCountdown";
import { requestWindow } from "./requestWindow";
import { whyLine } from "./whyLine";
import type { ApprovalRequest } from "./types";

const step = (i: number) => ({ "--i": i }) as CSSProperties;

type Props = {
  /** Everything waiting: drives the totals, which never change with the search. */
  waiting: ApprovalRequest[];
  /** The rows after search, filter and sort. */
  visible: ApprovalRequest[];
  toolbar: ReactNode;
  activeId: string | null;
  totalWaiting: number;
  sameAsset: boolean;
  earliestExpiry: string | undefined;
  onSelect: (id: string) => void;
};

/** Left column: totals waiting on the reviewer, the selectable queue, and the keyboard hint. */
export function ApprovalQueue({ waiting, visible, toolbar, activeId, totalWaiting, sameAsset, earliestExpiry, onSelect }: Props) {
  const flagged = waiting.filter((entry) => entry.riskFlags.length > 0).length;

  return (
    <div className="space-y-3 lg:sticky lg:top-24">
      <div className="rise glass-strong opal-edge overflow-hidden rounded-[1.35rem]" style={step(0)}>
        <div className="grid grid-cols-2 divide-x divide-ink/5">
          <div className="p-4 sm:p-5">
            <p className="text-[0.68rem] font-semibold tracking-[0.08em] text-brand-muted uppercase">Waiting</p>
            <p className="mt-1.5 font-display text-4xl font-bold tracking-tight text-brand-indigo tabular-nums">
              <CountUp value={waiting.length} />
            </p>
            <p className="mt-1 text-xs text-brand-muted">
              {waiting.length === 1 ? "request" : "requests"}
              {flagged > 0 ? ` · ${flagged} flagged` : ""}
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-[0.68rem] font-semibold tracking-[0.08em] text-brand-muted uppercase">Total value</p>
            <p className="mt-1.5 font-display text-4xl font-bold tracking-tight text-brand-indigo tabular-nums">
              {sameAsset ? <CountUp value={totalWaiting} decimals={2} /> : <span className="text-xl">Mixed</span>}
            </p>
            <p className="mt-1 text-xs text-brand-muted">{sameAsset ? waiting[0].asset : "several assets"}</p>
          </div>
        </div>
        <p className="border-t border-ink/5 bg-brand-pearl/70 px-4 py-2.5 text-xs text-brand-muted sm:px-5">
          Earliest expiry {earliestExpiry ? formatUtc(earliestExpiry) : "unknown"}. Expired requests cannot be reused.
        </p>
      </div>

      {toolbar}

      {visible.length === 0 ? (
        <p role="status" className="glass-thin rounded-[1.15rem] px-4 py-6 text-center text-sm text-brand-muted">
          No waiting request matches. Clear the search or filter to see all {waiting.length}.
        </p>
      ) : null}

      <ul className="grid gap-2" aria-label="Approval queue">
        {visible.map((entry, position) => {
          const selected = entry.id === activeId;
          const flags = entry.riskFlags.length;
          return (
            <li key={entry.id} id={`approval-${entry.id}`} className="rise scroll-mt-24" style={step(position + 1)}>
              <button
                type="button"
                onClick={() => onSelect(entry.id)}
                aria-current={selected ? "true" : undefined}
                className={`group relative w-full overflow-hidden rounded-[1.15rem] p-4 text-left transition duration-200 ease-[var(--ease)] ${
                  selected ? "glass-strong shadow-raise-3" : "glass-thin hover:bg-white/90 hover:shadow-raise-2"
                }`}
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate text-sm font-semibold">
                    {entry.agentName} <span className="font-normal text-brand-muted">→</span> {entry.providerName}
                  </span>
                  <span className="shrink-0 font-display text-base font-bold text-brand-indigo tabular-nums">
                    {formatAmount(entry.amount, entry.asset)}
                  </span>
                </span>
                <span className="mt-0.5 block truncate text-xs text-brand-muted">{entry.serviceName}</span>
                <span className="mt-1 block truncate text-xs font-medium text-brand-indigo">{whyLine(entry)}</span>
                <span className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-brand-muted">
                  {flags > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-warn-soft px-2 py-0.5 font-semibold text-warn-ink ring-1 ring-transparent ring-inset">
                      <span className="h-1.5 w-1.5 rounded-full bg-warn" aria-hidden="true" />
                      {flags} risk {flags === 1 ? "flag" : "flags"}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/70 px-2 py-0.5 font-medium ring-1 ring-transparent ring-inset">
                      No flags
                    </span>
                  )}
                  <span>{requestWindow(entry)} window</span>
                  <span aria-hidden="true">·</span>
                  <span><ExpiryCountdown expiresAt={entry.expiresAt} /></span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <p className="hidden flex-wrap items-center gap-1.5 px-1 text-xs text-brand-muted sm:flex" aria-hidden="true">
        <kbd className="kbd">J</kbd>
        <kbd className="kbd">K</kbd> move
        <kbd className="kbd ml-2">A</kbd> approve
        <kbd className="kbd ml-2">R</kbd> reject
      </p>
    </div>
  );
}
