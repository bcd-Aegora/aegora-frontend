"use client";

import Link from "next/link";
import { Card, DecisionBadge, DecisionLine, StatusBadge } from "@/components/ui";
import type { Decision } from "@/lib/domain/decision";
import { formatAmount, formatUtc } from "@/lib/format";
import { buildDecisionLine } from "./decisionLine";
import { OUTCOME_LABEL, OUTCOME_TONE } from "./outcome";
import type { Transaction } from "./types";

const AVATAR: Record<Decision | "UNKNOWN", string> = {
  ALLOW: "bg-ok-soft text-ok-ink",
  REVIEW: "bg-warn-soft text-warn-ink",
  BLOCK: "bg-bad-soft text-bad-ink",
  UNKNOWN: "bg-brand-ice text-brand-muted",
};
const GLYPH: Record<Decision | "UNKNOWN", string> = { ALLOW: "✓", REVIEW: "II", BLOCK: "✕", UNKNOWN: "?" };

export function RequestRow(
  props:
    | { tx: Transaction; variant: "compact" }
    | {
        tx: Transaction;
        variant: "openable";
        selected: boolean;
        onOpen: (trigger: HTMLElement) => void;
      },
): React.JSX.Element {
  const { tx } = props;

  if (props.variant === "compact") {
    return (
      <li>
        <Link
          href={`/transactions?tx=${tx.id}`}
          className="flex flex-wrap items-center gap-3 px-4 py-3.5 transition-colors duration-150 first:rounded-t-[1.15rem] last:rounded-b-[1.15rem] hover:bg-[#f6f8fd]"
        >
          <span
            aria-hidden="true"
            className={`relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold ring-4 ring-white/90 ${AVATAR[tx.decision ?? "UNKNOWN"]}`}
          >
            {GLYPH[tx.decision ?? "UNKNOWN"]}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold break-words">
              {tx.agentName} → {tx.providerName}
            </p>
            <p className="truncate text-xs text-brand-muted">
              {tx.serviceName}, {formatUtc(tx.requestedAt)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-display text-base font-bold tracking-tight tabular-nums">
              {formatAmount(tx.amount, tx.asset)}
            </span>
            <DecisionBadge decision={tx.decision} />
            <span className="hidden 2xl:inline-flex">
              <StatusBadge tone={OUTCOME_TONE[tx.outcome]}>{OUTCOME_LABEL[tx.outcome]}</StatusBadge>
            </span>
          </div>
          <div className="basis-full pl-12">
            <DecisionLine steps={buildDecisionLine(tx)} />
          </div>
        </Link>
      </li>
    );
  }

  const { selected, onOpen } = props;

  return (
    <li id={`tx-${tx.id}`} className="premium-row" data-open={selected}>
      <Card className="!rounded-[1.5rem] !p-0 overflow-hidden">
        <button
          type="button"
          onClick={(event) => onOpen(event.currentTarget)}
          aria-haspopup="dialog"
          aria-current={selected ? "true" : undefined}
          className="grid w-full gap-3 p-5 text-left transition-colors hover:bg-[#f8faff] sm:grid-cols-[auto_1fr_auto] sm:items-center sm:gap-5 sm:p-6"
        >
          <span
            aria-hidden="true"
            className={`hidden h-12 w-12 place-items-center rounded-full text-base font-bold sm:grid ${AVATAR[tx.decision ?? "UNKNOWN"]}`}
          >
            {GLYPH[tx.decision ?? "UNKNOWN"]}
          </span>
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2">
              <DecisionBadge decision={tx.decision} />
              <StatusBadge tone={OUTCOME_TONE[tx.outcome]}>{OUTCOME_LABEL[tx.outcome]}</StatusBadge>
            </span>
            <span className="mt-2.5 block text-base font-semibold break-words text-ink">
              {tx.agentName} → {tx.providerName}
              <span className="font-normal text-brand-muted"> · {tx.serviceName}</span>
            </span>
            <span className="mt-0.5 block text-xs text-brand-muted">
              {formatUtc(tx.requestedAt)} · policy v{tx.policyVersion}
            </span>
          </span>
          <span className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-0.5">
            <span className="font-display text-2xl font-bold tracking-tight text-ink tabular-nums">
              {formatAmount(tx.amount, tx.asset)}
            </span>
            <span className="text-xs text-brand-muted">
              {tx.network}
              <span aria-hidden="true" className="ml-2 inline-block">
                ›
              </span>
              <span className="sr-only"> Open details</span>
            </span>
          </span>
        </button>
      </Card>
    </li>
  );
}
