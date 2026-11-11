import type { CSSProperties } from "react";
import { CountUp, DecisionBadge } from "@/components/ui";
import { formatAmount, formatUtc } from "@/lib/format";
import type { ApprovalRequest } from "./types";

const step = (i: number) => ({ "--i": i }) as CSSProperties;

type Props = {
  waiting: ApprovalRequest[];
  activeId: string | null;
  totalWaiting: number;
  sameAsset: boolean;
  earliestExpiry: string | undefined;
  onSelect: (id: string) => void;
};

/** Left column: totals waiting on the reviewer, the selectable queue, and the keyboard hint. */
export function ApprovalQueue({ waiting, activeId, totalWaiting, sameAsset, earliestExpiry, onSelect }: Props) {
  return (
        <div className="space-y-3 lg:sticky lg:top-24">
          <div className="rise glass rounded-[1.15rem] p-4" style={step(0)}>
            <p className="text-[0.7rem] font-semibold tracking-[0.04em] text-brand-muted uppercase">
              Waiting for you
            </p>
            <p className="mt-1.5 font-display text-3xl font-bold tracking-tight text-brand-indigo tabular-nums">
              <CountUp value={waiting.length} />
              <span className="mx-2 text-brand-muted/60" aria-hidden="true">
                ·
              </span>
              {sameAsset ? (
                <>
                  <CountUp value={totalWaiting} decimals={2} />
                  <span className="ml-1.5 text-base font-semibold">{waiting[0].asset}</span>
                </>
              ) : (
                <span className="text-lg">Mixed assets</span>
              )}
            </p>
            <p className="mt-1 text-xs text-brand-muted">
              Earliest expiry {earliestExpiry ? formatUtc(earliestExpiry) : ""}. Expired requests cannot be reused.
            </p>
          </div>

          <ul className="grid gap-2" aria-label="Approval queue">
            {waiting.map((entry, position) => {
              const selected = entry.id === activeId;
              return (
                <li key={entry.id} id={`approval-${entry.id}`} className="rise scroll-mt-24" style={step(position + 1)}>
                  <button
                    type="button"
                    onClick={() => onSelect(entry.id)}
                    aria-current={selected ? "true" : undefined}
                    className={`w-full rounded-[1.15rem] p-4 text-left transition duration-200 ease-[var(--ease)] ${
                      selected
                        ? "glass-strong opal-edge"
                        : "glass-thin hover:brightness-[1.02]"
                    }`}
                  >
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 truncate text-sm font-semibold">
                        {entry.agentName} → {entry.providerName}
                      </span>
                      <span className="shrink-0 font-display text-base font-bold text-brand-indigo tabular-nums">
                        {formatAmount(entry.amount, entry.asset)}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-brand-muted">{entry.serviceName}</span>
                    <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-brand-muted">
                      <DecisionBadge decision="REVIEW" />
                      <span>Expires {formatUtc(entry.expiresAt)}</span>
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
