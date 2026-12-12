"use client";

import Link from "@/components/ui/HardLink";
import { StatusBadge } from "@/components/ui";
import type { ApiClient } from "@/lib/api/client";
import type { ApiTransaction } from "@/lib/api/types";
import { formatUtc } from "@/lib/format";
import { SettleNow } from "@/features/developers/SettleNow";
import { describeSettlement, explorerTxUrl } from "@/features/developers/describeSettlement";
import { isSettleable, settleDeadline } from "./settleWindow";
import type { ApprovalRequest } from "./types";

/** Whether the workspace's settlement transactions could be read for this page. */
export type SettlementLookup =
  | { status: "loading" }
  | { status: "ready"; byRequest: ReadonlyMap<string, ApiTransaction> }
  | { status: "unavailable" };

/**
 * What happened to an approved request's payment: its settlement outcome when one exists,
 * otherwise Settle now while the window is open. UX only: the backend refuses late or repeat settles.
 */
export function ApprovalSettlement({
  entry,
  lookup,
  api,
  canSettle,
}: {
  entry: ApprovalRequest;
  lookup: SettlementLookup;
  api: ApiClient;
  canSettle: boolean;
}) {
  if (entry.status !== "APPROVED") return null;

  const tx = lookup.status === "ready" ? lookup.byRequest.get(entry.transactionId) : undefined;
  if (tx) {
    const view = describeSettlement(tx);
    const explorer = explorerTxUrl(tx.network, tx.settlementReference);
    return (
      <div className="mt-3 space-y-1.5">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge tone={view.tone === "info" ? "neutral" : view.tone}>{`Payment: ${view.title}`}</StatusBadge>
          <Link
            href={`/transactions?tx=${entry.transactionId}`}
            className="text-xs font-semibold text-brand-indigo underline underline-offset-2 hover:text-brand-indigo-hover"
          >
            Open in Payments
          </Link>
          {explorer ? (
            <a
              href={explorer}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-brand-indigo underline underline-offset-2 hover:text-brand-indigo-hover"
            >
              View on BaseScan
            </a>
          ) : null}
        </div>
        <p className="text-xs text-brand-muted">{view.detail}</p>
      </div>
    );
  }

  const deadline = settleDeadline(entry);
  if (!deadline || !entry.amountBaseUnits || !isSettleable(entry)) {
    return lookup.status === "ready" ? (
      <p className="mt-3 text-xs text-brand-muted">Not paid. The 60-minute settle window has closed.</p>
    ) : null;
  }

  if (lookup.status === "loading") return null;
  if (lookup.status === "unavailable") {
    // Unknown is not "unpaid": never offer to pay when the outcome cannot be checked.
    return (
      <p className="mt-3 text-xs text-warn-ink">
        Could not check whether this was paid.{" "}
        <Link href="/transactions" className="font-semibold underline underline-offset-2">
          Check Payments
        </Link>{" "}
        before settling.
      </p>
    );
  }
  if (!canSettle) {
    return (
      <p className="mt-3 text-xs text-brand-muted">
        Approved, not paid yet. Someone who can execute payments, or the agent, must settle it by {formatUtc(deadline.toISOString())}.
      </p>
    );
  }
  return (
    <div className="mt-3 space-y-1.5">
      <p className="text-xs text-brand-muted">
        Approved but not paid until settled. Settle by {formatUtc(deadline.toISOString())}.
      </p>
      <SettleNow
        api={api}
        paymentRequestId={entry.transactionId}
        amountBaseUnits={entry.amountBaseUnits}
        asset={entry.asset}
        network={entry.network}
        providerName={entry.providerName}
      />
    </div>
  );
}
