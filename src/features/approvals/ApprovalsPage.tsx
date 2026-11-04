"use client";

import { FormEvent, useState } from "react";
import {
  Button,
  Card,
  DecisionBadge,
  EmptyState,
  Facts,
  Field,
  Notice,
  PageHeader,
  SectionHeading,
  StatusBadge,
  type StatusTone,
} from "@/components/ui";
import { REASON_COPY } from "@/lib/domain/decision";
import { formatAmount, formatUtc } from "@/lib/format";
import { decideApproval, useApprovals } from "./approvalsStore";
import type { ApprovalRequest, ApprovalStatus } from "./types";

type Pending = { id: string; kind: "APPROVED" | "REJECTED" } | null;
type Feedback = { tone: "success" | "info"; text: string } | null;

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

export function ApprovalsPage({ reviewer }: { reviewer: string }) {
  const approvals = useApprovals();
  const [pending, setPending] = useState<Pending>(null);
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const waiting = approvals.filter((item) => item.status === "PENDING");
  const history = approvals.filter((item) => item.status !== "PENDING");

  const begin = (id: string, kind: "APPROVED" | "REJECTED") => {
    setPending({ id, kind });
    setNote("");
    setNoteError(null);
  };

  const cancel = () => {
    setPending(null);
    setNoteError(null);
  };

  const confirm = (event: FormEvent<HTMLFormElement>, item: ApprovalRequest) => {
    event.preventDefault();
    if (!pending) return;
    if (pending.kind === "REJECTED" && note.trim().length < 3) {
      setNoteError("Give a short reason. It is kept in the audit trail.");
      return;
    }
    decideApproval(item.id, pending.kind, reviewer, note);
    setPending(null);
    setFeedback({
      tone: pending.kind === "APPROVED" ? "success" : "info",
      text:
        pending.kind === "APPROVED"
          ? `Approved ${formatAmount(item.amount, item.asset)} to ${item.providerName}. Demo only: no payment was sent. Once connected, the backend submits it.`
          : `Rejected ${formatAmount(item.amount, item.asset)} to ${item.providerName}. No funds moved.`,
    });
  };

  return (
    <section className="space-y-6">
      <PageHeader
        title="Approvals"
        description="Payments a policy sent to a person. Nothing settles until someone decides."
        eyebrow={<StatusBadge tone="neutral">Demo data · decisions are not saved</StatusBadge>}
      />

      <div className="min-h-5" aria-live="polite">
        {feedback ? <Notice tone={feedback.tone}>{feedback.text}</Notice> : null}
      </div>

      <div className="space-y-3">
        <SectionHeading
          title={`Waiting for you (${waiting.length})`}
          hint="Check amount, asset, network and provider before deciding."
        />
        {waiting.length === 0 ? (
          <EmptyState
            title="Queue is clear"
            description="New REVIEW requests from agents appear here the moment a policy sends them to a person."
          />
        ) : (
          <ul className="space-y-3">
            {waiting.map((item) => {
              const active = pending?.id === item.id ? pending : null;
              return (
                <li key={item.id}>
                  <Card tone="attention">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <DecisionBadge decision="REVIEW" />
                          <span className="text-xs text-brand-muted">
                            Requested {formatUtc(item.requestedAt)}
                          </span>
                        </div>
                        <h3 className="mt-2 text-lg font-semibold break-words">
                          {item.agentName} wants to pay {item.providerName}
                        </h3>
                        <p className="text-sm text-brand-muted">{item.serviceName}</p>
                      </div>
                      <p className="font-display text-3xl font-bold tracking-tight tabular-nums">
                        {formatAmount(item.amount, item.asset)}
                      </p>
                    </div>

                    <div className="mt-4">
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
                    </div>

                    <div className="mt-4 grid gap-3 rounded-xl bg-brand-pearl/70 p-3 text-sm sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold text-brand-muted">Why review</p>
                        <ul className="mt-1 grid gap-1">
                          {item.reasonCodes.map((code) => (
                            <li key={code}>{REASON_COPY[code]}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-brand-muted">Risk flags</p>
                        {item.riskFlags.length === 0 ? (
                          <p className="mt-1">None raised.</p>
                        ) : (
                          <ul className="mt-1 grid gap-1">
                            {item.riskFlags.map((flag) => (
                              <li key={flag} className="flex gap-2">
                                <span aria-hidden="true" className="text-warn">
                                  ▲
                                </span>
                                {flag}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>

                    {active ? (
                      <form
                        onSubmit={(event) => confirm(event, item)}
                        noValidate
                        className={`mt-4 grid gap-3 rounded-xl border p-3 ${
                          active.kind === "APPROVED"
                            ? "border-ok/30 bg-ok-soft"
                            : "border-bad/30 bg-bad-soft"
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
                          onChange={(event) => setNote(event.target.value)}
                          error={noteError}
                          autoComplete="off"
                          autoFocus
                        />
                        <div className="flex flex-wrap gap-2">
                          <Button type="submit" variant={active.kind === "APPROVED" ? "primary" : "dangerSolid"}>
                            {active.kind === "APPROVED" ? "Confirm approval" : "Confirm rejection"}
                          </Button>
                          <Button variant="secondary" onClick={cancel}>
                            Cancel
                          </Button>
                        </div>
                      </form>
                    ) : (
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Button
                          aria-label={`Approve ${formatAmount(item.amount, item.asset)} to ${item.providerName}`}
                          onClick={() => begin(item.id, "APPROVED")}
                        >
                          Approve…
                        </Button>
                        <Button
                          variant="danger"
                          aria-label={`Reject ${formatAmount(item.amount, item.asset)} to ${item.providerName}`}
                          onClick={() => begin(item.id, "REJECTED")}
                        >
                          Reject…
                        </Button>
                      </div>
                    )}
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="space-y-3">
        <SectionHeading title="Decided" hint="Approver identity and time are part of the evidence." />
        <ul className="grid gap-2.5">
          {history.map((item) => (
            <li key={item.id}>
              <Card className="!p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="min-w-0 text-sm font-semibold break-words">
                    {item.agentName} → {item.providerName}{" "}
                    <span className="font-normal text-brand-muted">· {item.serviceName}</span>
                  </p>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold tabular-nums">
                      {formatAmount(item.amount, item.asset)}
                    </span>
                    <StatusBadge tone={STATUS_TONE[item.status]}>{STATUS_LABEL[item.status]}</StatusBadge>
                  </div>
                </div>
                <p className="mt-1.5 text-xs text-brand-muted">
                  {item.status === "EXPIRED"
                    ? `No decision before ${formatUtc(item.expiresAt)}. Expired approvals cannot be reused; the agent must ask again.`
                    : `${item.decidedBy ?? "A reviewer"} · ${item.decidedAt ? formatUtc(item.decidedAt) : ""}${
                        item.decisionNote ? ` · “${item.decisionNote}”` : ""
                      }`}
                </p>
              </Card>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
