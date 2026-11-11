import Link from "next/link";
import { Card, EmptyState, SectionHeading, StatusBadge, type StatusTone } from "@/components/ui";
import { formatAmount, formatUtc } from "@/lib/format";
import type { ApprovalRequest, ApprovalStatus } from "./types";

const STATUS_TONE: Record<ApprovalStatus, StatusTone> = {
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "danger",
  EXPIRED: "neutral",
};
const STATUS_LABEL: Record<ApprovalStatus, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  EXPIRED: "Expired",
};

/** Approved, rejected and expired requests, with who decided and when. */
export function DecidedList({ history }: { history: ApprovalRequest[] }) {
  return (
    <div className="space-y-3">
        <SectionHeading title="Decided" hint="Approver identity and time are part of the evidence." />
            {history.length === 0 ? (
              <EmptyState title="Nothing decided yet" description="Approved and rejected requests are listed here, with who decided and when." />
            ) : (
            <ul className="grid gap-2.5">
              {history.map((entry) => (
                <li key={entry.id}>
                  <Card className="!p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="min-w-0 text-sm font-semibold break-words">
                        {entry.agentName} → {entry.providerName}{" "}
                        <span className="font-normal text-brand-muted">· {entry.serviceName}</span>
                      </p>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold tabular-nums">
                          {formatAmount(entry.amount, entry.asset)}
                        </span>
                        <StatusBadge tone={STATUS_TONE[entry.status]}>{STATUS_LABEL[entry.status]}</StatusBadge>
                      </div>
                    </div>
                    <Link
                      href={`/transactions?tx=${entry.transactionId}`}
                      className="mt-1.5 inline-block text-xs font-semibold text-brand-indigo underline underline-offset-2"
                    >
                      Audit trail
                    </Link>
                    <p className="mt-1 text-xs text-brand-muted">
                      {entry.status === "EXPIRED"
                        ? `No decision before ${formatUtc(entry.expiresAt)}. Expired approvals cannot be reused; the agent must ask again.`
                        : `${entry.decidedBy ?? "A reviewer"} · ${entry.decidedAt ? formatUtc(entry.decidedAt) : ""}${
                            entry.decisionNote ? ` · “${entry.decisionNote}”` : ""
                          }`}
                    </p>
                  </Card>
                </li>
              ))}
            </ul>
            )}
    </div>
  );
}
