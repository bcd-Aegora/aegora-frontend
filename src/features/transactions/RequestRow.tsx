"use client";

import Link from "next/link";
import { useId } from "react";
import {
  Card,
  DecisionBadge,
  Facts,
  StatusBadge,
  Timeline,
} from "@/components/ui";
import type { Decision } from "@/lib/domain/decision";
import { formatAmount, formatUtc, shortHash } from "@/lib/format";
import { OUTCOME_LABEL, OUTCOME_MONEY, OUTCOME_TONE } from "./outcome";
import { buildTimeline } from "./timeline";
import type { Transaction } from "./types";

const AVATAR: Record<Decision, string> = {
  ALLOW: "bg-ok-soft text-ok-ink",
  REVIEW: "bg-warn-soft text-warn-ink",
  BLOCK: "bg-bad-soft text-bad-ink",
};
const GLYPH: Record<Decision, string> = { ALLOW: "✓", REVIEW: "II", BLOCK: "✕" };

export function RequestRow(props:
  | { tx: Transaction; variant: "compact" }
  | { tx: Transaction; variant: "expandable"; open: boolean; onToggle: () => void }
): React.JSX.Element {
  const panelId = useId();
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
            className={`relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold ring-4 ring-white/90 ${AVATAR[tx.decision]}`}
          >
            {GLYPH[tx.decision]}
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
        </Link>
      </li>
    );
  }

  const { open, onToggle } = props;
  return (
    <li id={`tx-${tx.id}`} data-open={open} className="premium-row scroll-mt-24">
      <Card className="!rounded-[1.5rem] !p-0 overflow-hidden">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={panelId}
          className="grid w-full gap-3 p-5 text-left transition-colors hover:bg-[#f8faff] sm:grid-cols-[auto_1fr_auto] sm:items-center sm:gap-5 sm:p-6"
        >
          <span
            aria-hidden="true"
            className={`hidden h-12 w-12 place-items-center rounded-full text-base font-bold sm:grid ${AVATAR[tx.decision]}`}
          >
            {GLYPH[tx.decision]}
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
                {open ? "▴" : "▾"}
              </span>
              <span className="sr-only">{open ? " Hide timeline" : " Show timeline"}</span>
            </span>
          </span>
        </button>

        {open ? (
          <div id={panelId} className="mx-2 mb-2 grid gap-8 rounded-[1.2rem] bg-[#f3f6ff] p-5 sm:mx-3 sm:mb-3 sm:p-7 lg:grid-cols-[1fr_1fr]">
            <div className="space-y-4">
              <p className="text-sm font-semibold">{OUTCOME_MONEY[tx.outcome]}</p>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold text-brand-indigo">
                {tx.approvalId ? (
                  <Link href="/approvals" className="underline underline-offset-2">
                    {tx.outcome === "AWAITING_APPROVAL" ? "Decide in Approvals" : `Approval ${tx.approvalId}`}
                  </Link>
                ) : null}
                {tx.txHash || tx.anchorTx ? (
                  <Link href="/trust" className="underline underline-offset-2">
                    See on-chain evidence
                  </Link>
                ) : null}
                <Link href={`/agents`} className="underline underline-offset-2">
                  {tx.agentName}
                </Link>
              </div>
              <Facts
                items={[
                  { label: "Amount", value: formatAmount(tx.amount, tx.asset) },
                  { label: "Network", value: tx.network },
                  { label: "Provider", value: `${tx.providerName}${tx.providerVerified ? "" : " (unverified)"}` },
                  { label: "Service", value: tx.serviceName },
                  { label: "Policy version", value: `v${tx.policyVersion}` },
                  { label: "Correlation ID", value: tx.correlationId },
                  { label: "Request hash", value: shortHash(tx.requestHash) },
                  ...(tx.txHash ? [{ label: "Transaction hash", value: shortHash(tx.txHash) }] : []),
                ]}
              />
            </div>
            <div>
              <h3 className="mb-3 font-display text-base font-semibold">Audit timeline</h3>
              <Timeline label={`Audit timeline for ${tx.id}`} steps={buildTimeline(tx)} />
            </div>
          </div>
        ) : null}
      </Card>
    </li>
  );
}
