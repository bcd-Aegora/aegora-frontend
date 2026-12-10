import Link from "@/components/ui/HardLink";
import { formatAmount, formatUtc } from "@/lib/format";
import type { ApprovalRequest } from "./types";

export type Receipt = {
  key: number;
  kind: "APPROVED" | "REJECTED";
  item: ApprovalRequest;
  by: string;
  at: string;
};

/** Transient confirmation after a decision. The durable record is the Decided list. */
export function DecisionReceipt({
  receipt,
  onOpenAudit,
}: {
  receipt: Receipt;
  onOpenAudit?: (item: ApprovalRequest) => void;
}) {  return (
      <div key={receipt.key} className="receipt sticky top-20 z-20" role="status">
        <div>
          <div
            className={`flex items-center gap-4 rounded-3xl border p-4 shadow-raise-3 backdrop-blur-xl sm:p-5 ${
              receipt.kind === "APPROVED"
                ? "border-transparent bg-ok-soft text-ok-ink"
                : "border-transparent bg-bad-soft text-bad-ink"
            }`}
          >
            <svg aria-hidden="true" viewBox="0 0 48 48" className="h-12 w-12 shrink-0" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="24" cy="24" r="20" className="stamp-ring" pathLength="1" />
              {receipt.kind === "APPROVED" ? (
                <path d="M14 25l7 7 13-15" className="stamp-mark" pathLength="1" />
              ) : (
                <path d="M17 17l14 14M31 17L17 31" className="stamp-mark" pathLength="1" />
              )}
            </svg>
            <div className="min-w-0">
              <p className="font-display text-lg font-semibold">
                {receipt.kind === "APPROVED" ? "Approved" : "Rejected"} ·{" "}
                <span className="tabular-nums">{formatAmount(receipt.item.amount, receipt.item.asset)}</span>
              </p>
              <p className="text-sm">
                {receipt.item.providerName} on {receipt.item.network}. Recorded by {receipt.by} at{" "}
                {formatUtc(receipt.at)}.
              </p>
              {onOpenAudit ? (
                <button
                  type="button"
                  onClick={() => onOpenAudit(receipt.item)}
                  className="mt-1 inline-block text-sm font-semibold underline underline-offset-2"
                >
                  See the audit trail
                </button>
              ) : (
                <Link
                  href={`/transactions?tx=${receipt.item.transactionId}`}
                  className="mt-1 inline-block text-sm font-semibold underline underline-offset-2"
                >
                  See the audit trail
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
  );
}
