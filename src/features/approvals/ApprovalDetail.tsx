import type { FormEvent } from "react";
import { Button, DecisionBadge, Facts, Field } from "@/components/ui";
import { REASON_COPY } from "@/lib/domain/decision";
import { formatAmount, formatUtc } from "@/lib/format";
import type { ApprovalRequest } from "./types";

export type PendingDecision = { id: string; kind: "APPROVED" | "REJECTED" };

type Props = {
  item: ApprovalRequest;
  /** Set while the reviewer is confirming approve or reject for this item. */
  active: PendingDecision | null;
  note: string;
  noteError: string | null;
  submitting: boolean;
  /** UX only — backend still enforces approvals:decide. */
  canDecide?: boolean;
  onNoteChange: (value: string) => void;
  onBegin: (kind: "APPROVED" | "REJECTED") => void;
  onCancel: () => void;
  onConfirm: (event: FormEvent<HTMLFormElement>) => void;
};

/** Right column: amount, provider, policy, reasons and the approve / reject confirmation. */
export function ApprovalDetail({
  item,
  active,
  note,
  noteError,
  submitting,
  canDecide = true,
  onNoteChange,
  onBegin,
  onCancel,
  onConfirm,
}: Props) {
  return (
          <article
            id="approval-detail"
            key={item.id}
            aria-label={`${item.agentName} wants to pay ${item.providerName}`}
            className="rise scroll-mt-24 glass-strong opal-edge overflow-hidden rounded-[1.35rem]"
          >
            <header className="ink-surface p-5 sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <DecisionBadge decision="REVIEW" />
                <span className="text-xs text-white/75">Requested {formatUtc(item.requestedAt)}</span>
              </div>
              <h2 className="mt-3 font-display text-xl font-semibold tracking-tight break-words sm:text-2xl">
                {item.agentName} wants to pay {item.providerName}
              </h2>
              <p className="text-sm text-white/75">{item.serviceName}</p>
              <p className="mt-5 font-display text-5xl font-bold tracking-tight tabular-nums sm:text-6xl">
                {item.amount}
                <span className="ml-2 text-xl font-semibold text-white/80 sm:text-2xl">{item.asset}</span>
              </p>
              <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/80">
                <span>{item.network}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {item.providerName} {item.providerVerified ? "(verified)" : "(not verified)"}
                </span>
                <span aria-hidden="true">·</span>
                <span>Policy v{item.policyVersion}</span>
              </p>
            </header>

            <div className="space-y-5 p-5 sm:p-7">
              <Facts
                columns={3}
                items={[
                  { label: "Network", value: item.network },
                  {
                    label: "Provider",
                    value: `${item.providerName}${item.providerVerified ? " · verified" : " · not verified"}`,
                  },
                  { label: "Recipient", value: item.recipient },
                  { label: "Policy version", value: `v${item.policyVersion}` },
                  { label: "Expires", value: formatUtc(item.expiresAt) },
                  { label: "Reference", value: item.id },
                ]}
              />

              <div className="grid gap-4 glass-thin rounded-2xl p-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold text-brand-muted">Why review</p>
                  <ul className="mt-1.5 grid gap-1">
                    {item.reasonCodes.map((code) => (
                      <li key={code}>{REASON_COPY[code]}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-semibold text-brand-muted">Risk flags</p>
                  {item.riskFlags.length === 0 ? (
                    <p className="mt-1.5">None raised.</p>
                  ) : (
                    <ul className="mt-1.5 grid gap-1.5">
                      {item.riskFlags.map((flag) => (
                        <li key={flag} className="flex gap-2">
                          <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-warn" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M8 2.5 14 13H2L8 2.5Z" />
                            <path d="M8 6.5v3M8 11.5h.01" />
                          </svg>
                          {flag}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {active ? (
                <form
                  onSubmit={onConfirm}
                  noValidate
                  className={`grid gap-3 rounded-xl border p-4 ${
                    active.kind === "APPROVED" ? "border-ok/30 bg-ok-soft" : "border-bad/30 bg-bad-soft"
                  }`}
                >
                  <p className="text-sm font-semibold">
                    {active.kind === "APPROVED"
                      ? `Approve ${formatAmount(item.amount, item.asset)} to ${item.providerName} on ${item.network}?`
                      : `Reject ${formatAmount(item.amount, item.asset)} to ${item.providerName}?`}
                  </p>
                  <p className="text-sm">
                    {active.kind === "APPROVED"
                      ? `Aegora will let the backend pay under policy v${item.policyVersion}. Your name and the time are recorded.`
                      : "The agent is told the request was rejected and no funds move. Your reason is kept in the audit trail."}
                  </p>
                  <Field
                    label={active.kind === "APPROVED" ? "Note (optional)" : "Reason (required)"}
                    value={note}
                    onChange={(event) => onNoteChange(event.target.value)}
                    error={noteError}
                    autoComplete="off"
                    autoFocus
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" variant={active.kind === "APPROVED" ? "approve" : "dangerSolid"} disabled={submitting}>
                      {submitting
                        ? "Recording…"
                        : active.kind === "APPROVED"
                          ? "Confirm approval"
                          : "Confirm rejection"}
                    </Button>
                    <Button variant="secondary" onClick={onCancel} disabled={submitting}>
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : canDecide ? (
                <>
                  <div className="grid gap-2 text-sm sm:grid-cols-2">
                    <p className="rounded-xl border border-ok/30 bg-ok-soft px-3.5 py-3 text-ok-ink">
                      <strong>If you approve:</strong> the backend pays {formatAmount(item.amount, item.asset)} to{" "}
                      {item.providerName} on {item.network} under policy v{item.policyVersion}.
                    </p>
                    <p className="rounded-xl border border-bad/30 bg-bad-soft px-3.5 py-3 text-bad-ink">
                      <strong>If you reject:</strong> no funds move and the agent is told it was refused.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="approve"
                      aria-label={`Approve ${formatAmount(item.amount, item.asset)} to ${item.providerName}`}
                      onClick={() => onBegin("APPROVED")}
                      aria-keyshortcuts="A"
                    >
                      Approve…
                    </Button>
                    <Button
                      variant="danger"
                      aria-label={`Reject ${formatAmount(item.amount, item.asset)} to ${item.providerName}`}
                      onClick={() => onBegin("REJECTED")}
                      aria-keyshortcuts="R"
                    >
                      Reject…
                    </Button>
                  </div>
                </>
              ) : (
                <p className="text-sm text-brand-muted">
                  Your demo role can inspect this request but cannot approve or reject it.
                </p>
              )}
            </div>
          </article>
  );
}
