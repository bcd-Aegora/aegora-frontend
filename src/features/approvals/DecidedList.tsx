import Link from "next/link";
import { EmptyState, SectionHeading, StatusBadge, type StatusTone } from "@/components/ui";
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
const ICON_TONE: Record<ApprovalStatus, string> = {
  PENDING: "bg-warn-soft text-warn-ink",
  APPROVED: "bg-ok-soft text-ok-ink",
  REJECTED: "bg-bad-soft text-bad-ink",
  EXPIRED: "bg-brand-ice text-brand-muted",
};

function StatusIcon({ status }: { status: ApprovalStatus }) {
  return (
    <span aria-hidden="true" className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${ICON_TONE[status]}`}>
      <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {status === "APPROVED" ? (
          <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
        ) : status === "REJECTED" ? (
          <path d="M4 4l8 8M12 4l-8 8" />
        ) : (
          <>
            <circle cx="8" cy="8" r="5.5" />
            <path d="M8 5v3.2l2 1.3" />
          </>
        )}
      </svg>
    </span>
  );
}

/** Approved, rejected and expired requests, with who decided and when. */
export function DecidedList({
  history,
  onOpenAudit,
  onCollectSignature,
  signingId,
}: {
  history: ApprovalRequest[];
  onOpenAudit?: (item: ApprovalRequest) => void;
  onCollectSignature?: (item: ApprovalRequest) => void;
  signingId?: string | null;
}) {
  return (
    <div className="space-y-4">
      <SectionHeading
        title="Decided"
        hint="Approver identity and time are part of the evidence."
        action={
          history.length > 0 ? (
            <span className="text-xs font-semibold text-brand-muted tabular-nums">
              {history.length} {history.length === 1 ? "record" : "records"}
            </span>
          ) : undefined
        }
      />
      {history.length === 0 ? (
        <EmptyState
          title="Nothing decided yet"
          description="Approved and rejected requests are listed here, with who decided and when."
        />
      ) : (
        <ul className="glass divide-y divide-ink/5 overflow-hidden rounded-[1.35rem]">
          {history.map((entry) => (
            <li key={entry.id} className="flex items-start gap-3.5 p-4 transition-colors duration-200 hover:bg-white/60 sm:p-5">
              <StatusIcon status={entry.status} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="min-w-0 text-sm font-semibold break-words">
                    {entry.agentName} → {entry.providerName}{" "}
                    <span className="font-normal text-brand-muted">· {entry.serviceName}</span>
                  </p>
                  <span className="font-display text-base font-bold text-brand-indigo tabular-nums">
                    {formatAmount(entry.amount, entry.asset)}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-brand-muted">
                  {entry.status === "EXPIRED"
                    ? `No decision before ${formatUtc(entry.expiresAt)}. Expired approvals cannot be reused; the agent must ask again.`
                    : `${entry.decidedBy ?? "A reviewer"} · ${entry.decidedAt ? formatUtc(entry.decidedAt) : ""}${
                        entry.decisionNote ? ` · “${entry.decisionNote}”` : ""
                      }`}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-3">
                  <StatusBadge tone={STATUS_TONE[entry.status]}>{STATUS_LABEL[entry.status]}</StatusBadge>
                  {entry.status === "APPROVED" && onCollectSignature ? (
                    <button
                      type="button"
                      onClick={() => onCollectSignature(entry)}
                      disabled={signingId === entry.id}
                      className="text-xs font-semibold text-brand-indigo underline underline-offset-2 hover:text-brand-indigo-hover disabled:cursor-wait disabled:opacity-60"
                    >
                      {signingId === entry.id ? "Signing and submitting…" : "Sign & submit payment"}
                    </button>
                  ) : null}
                  {onOpenAudit ? (
                    <button
                      type="button"
                      onClick={() => onOpenAudit(entry)}
                      className="text-xs font-semibold text-brand-indigo underline underline-offset-2 hover:text-brand-indigo-hover"
                    >
                      Audit trail
                    </button>
                  ) : (
                    <Link
                      href={`/transactions?tx=${entry.transactionId}`}
                      className="text-xs font-semibold text-brand-indigo underline underline-offset-2 hover:text-brand-indigo-hover"
                    >
                      Audit trail
                    </Link>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
