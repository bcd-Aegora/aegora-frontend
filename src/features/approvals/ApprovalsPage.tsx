"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { AeriMascot } from "@/components/aeri/AeriMascot";
import {
  Button,
  Card,
  CountUp,
  DecisionBadge,
  Facts,
  Field,
  Notice,
  PageHeader,
  SectionHeading,
  StatusBadge,
  type StatusTone,
} from "@/components/ui";
import { REASON_COPY } from "@/lib/domain/decision";
import { formatAmount, formatUtc, toNumber } from "@/lib/format";
import { decideApproval, useApprovals } from "./approvalsStore";
import type { ApprovalRequest, ApprovalStatus } from "./types";

type Pending = { id: string; kind: "APPROVED" | "REJECTED" } | null;
type Receipt = { key: number; kind: "APPROVED" | "REJECTED"; item: ApprovalRequest; by: string; at: string };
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

const step = (i: number) => ({ "--i": i }) as CSSProperties;

export function ApprovalsPage({ reviewer }: { reviewer: string }) {
  const approvals = useApprovals();
  const [pending, setPending] = useState<Pending>(null);
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const receiptCount = useRef(0);

  const waiting = approvals.filter((item) => item.status === "PENDING");
  const history = approvals.filter((item) => item.status !== "PENDING");
  const sameAsset = waiting.every((item) => item.asset === waiting[0]?.asset);
  const totalWaiting = waiting.reduce((sum, item) => sum + toNumber(item.amount), 0);
  const earliestExpiry = [...waiting].sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))[0]?.expiresAt;

  // Derived, so a decided card never leaves a stale selection behind.
  const activeId = waiting.some((item) => item.id === focusId) ? focusId : (waiting[0]?.id ?? null);

  const moveFocus = (direction: 1 | -1) => {
    if (waiting.length === 0) return;
    const index = waiting.findIndex((item) => item.id === activeId);
    const next = waiting[(index + direction + waiting.length) % waiting.length];
    setFocusId(next.id);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(`approval-${next.id}`)?.scrollIntoView({
      block: "nearest",
      behavior: reduce ? "auto" : "smooth",
    });
  };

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
    const index = waiting.findIndex((entry) => entry.id === item.id);
    const successor = waiting[index + 1] ?? waiting[index - 1];
    decideApproval(item.id, pending.kind, reviewer, note);
    receiptCount.current += 1;
    setReceipt({ key: receiptCount.current, kind: pending.kind, item, by: reviewer, at: new Date().toISOString() });
    setPending(null);
    setFocusId(successor?.id ?? null);
    setFeedback({
      tone: pending.kind === "APPROVED" ? "success" : "info",
      text:
        pending.kind === "APPROVED"
          ? `Approved ${formatAmount(item.amount, item.asset)} to ${item.providerName}. Demo only: no payment was sent. Once connected, the backend submits it.`
          : `Rejected ${formatAmount(item.amount, item.asset)} to ${item.providerName}. No funds moved.`,
    });
  };

  // The receipt is a transient confirmation; the durable record is the Decided list below.
  useEffect(() => {
    if (!receipt) return;
    const timer = window.setTimeout(() => setReceipt(null), 6000);
    return () => window.clearTimeout(timer);
  }, [receipt]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      if (event.key === "Escape" && pending) {
        cancel();
        return;
      }
      if (pending) return;
      const key = event.key.toLowerCase();
      if (key === "j") moveFocus(1);
      else if (key === "k") moveFocus(-1);
      else if (key === "a" && activeId) begin(activeId, "APPROVED");
      else if (key === "r" && activeId) begin(activeId, "REJECTED");
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <section className="space-y-6">
      <PageHeader
        title="Approvals"
        description="Payments a policy sent to a person. Nothing settles until someone decides."
        actions={<StatusBadge tone="neutral">Demo data · decisions are not saved</StatusBadge>}
      />

      <div className="min-h-5" aria-live="polite">
        {feedback ? <Notice tone={feedback.tone}>{feedback.text}</Notice> : null}
      </div>

      {waiting.length > 0 ? (
        <section
          aria-label="Queue summary"
          className="rise grid gap-4 rounded-xl border border-white/80 bg-[linear-gradient(135deg,#f9fbff_0%,#ede8ff_60%,#fff1d6_100%)] p-5 shadow-[0_1px_2px_#192b780a,0_16px_40px_#4a5bbd1a] sm:grid-cols-3 sm:p-6"
        >
          <div>
            <p className="text-sm text-brand-muted">Waiting for you</p>
            <p className="font-display text-4xl font-bold tabular-nums text-brand-indigo">
              <CountUp value={waiting.length} />
            </p>
          </div>
          <div>
            <p className="text-sm text-brand-muted">Total at stake</p>
            <p className="font-display text-4xl font-bold tabular-nums text-brand-indigo">
              {sameAsset ? (
                <>
                  <CountUp value={totalWaiting} decimals={2} />
                  <span className="ml-1.5 text-lg font-semibold">{waiting[0].asset}</span>
                </>
              ) : (
                <span className="text-xl">Mixed assets</span>
              )}
            </p>
          </div>
          <div>
            <p className="text-sm text-brand-muted">Earliest expiry</p>
            <p className="mt-1 text-base font-semibold">{earliestExpiry ? formatUtc(earliestExpiry) : ""}</p>
            <p className="text-xs text-brand-muted">Expired requests cannot be reused.</p>
          </div>
        </section>
      ) : null}

      <div className="space-y-3">
        <SectionHeading
          title={`Waiting for you (${waiting.length})`}
          hint="Check amount, asset, network and provider before deciding."
          action={
            waiting.length > 0 ? (
              <p className="hidden items-center gap-1.5 text-xs text-brand-muted sm:flex" aria-hidden="true">
                <kbd className="kbd">J</kbd>
                <kbd className="kbd">K</kbd> move
                <kbd className="kbd ml-2">A</kbd> approve
                <kbd className="kbd ml-2">R</kbd> reject
              </p>
            ) : null
          }
        />
        {waiting.length === 0 ? (
          <Card className="rise flex flex-col items-center gap-2 py-8 text-center">
            <div className="h-32 w-32" aria-hidden="true">
              <AeriMascot mood="happy" renderMode="layered" />
            </div>
            <h3 className="font-display text-xl font-semibold">Queue is clear</h3>
            <p className="max-w-sm text-sm text-brand-muted">
              New REVIEW requests from agents appear here the moment a policy sends them to a person.
            </p>
          </Card>
        ) : (
          <ul className="space-y-3">
            {receipt ? (
              <li key={receipt.key} className="receipt sticky top-16 z-10" role="status">
                <div>
                  <div
                    className={`flex items-center gap-4 rounded-xl border p-4 sm:p-5 ${
                      receipt.kind === "APPROVED"
                        ? "border-ok/40 bg-ok-soft text-ok-ink"
                        : "border-bad/40 bg-bad-soft text-bad-ink"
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
                      <Link
                        href={`/transactions?tx=${receipt.item.transactionId}`}
                        className="mt-1 inline-block text-sm font-semibold underline underline-offset-2"
                      >
                        See the audit trail
                      </Link>
                    </div>
                  </div>
                </div>
              </li>
            ) : null}
            {waiting.map((item, position) => {
              const active = pending?.id === item.id ? pending : null;
              return (
                <li key={item.id} id={`approval-${item.id}`} className="rise scroll-mt-24" style={step(position + 1)}>
                  <Card
                    tone="attention"
                    className={`transition-shadow duration-200 ${
                      item.id === activeId ? "!shadow-[0_0_0_2px_var(--color-brand-indigo),0_16px_40px_#4a5bbd2e]" : ""
                    }`}
                  >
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
                      <p className="rounded-lg bg-brand-lilac-soft px-4 py-2 font-display text-3xl font-bold tracking-tight text-brand-indigo tabular-nums">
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

                    {active ? null : (
                      <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                        <p className="rounded-lg border border-ok/30 bg-ok-soft px-3 py-2 text-ok-ink">
                          <strong>If you approve:</strong> the backend pays {formatAmount(item.amount, item.asset)} to{" "}
                          {item.providerName} on {item.network} under policy v{item.policyVersion}.
                        </p>
                        <p className="rounded-lg border border-bad/30 bg-bad-soft px-3 py-2 text-bad-ink">
                          <strong>If you reject:</strong> no funds move and the agent is told it was refused.
                        </p>
                      </div>
                    )}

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
                          aria-keyshortcuts="A"
                        >
                          Approve…
                        </Button>
                        <Button
                          variant="danger"
                          aria-label={`Reject ${formatAmount(item.amount, item.asset)} to ${item.providerName}`}
                          onClick={() => begin(item.id, "REJECTED")}
                          aria-keyshortcuts="R"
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
                <Link
                  href={`/transactions?tx=${item.transactionId}`}
                  className="mt-1.5 inline-block text-xs font-semibold text-brand-indigo underline underline-offset-2"
                >
                  Audit trail
                </Link>
                <p className="mt-1 text-xs text-brand-muted">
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
