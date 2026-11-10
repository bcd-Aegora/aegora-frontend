"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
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
  Term, EmptyState } from "@/components/ui";
import { ApiClient, ApiClientError } from "@/lib/api/client";
import { REASON_COPY } from "@/lib/domain/decision";
import { formatAmount, formatUtc, toNumber } from "@/lib/format";
import {
  decideApproval,
  replaceApprovals,
  upsertApproval,
  useApprovals,
} from "./approvalsStore";
import { mapApiApproval } from "./mapApiApproval";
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

export function ApprovalsPage({
  reviewer,
  workspaceId = "ws_demo",
}: {
  reviewer: string;
  workspaceId?: string;
}) {
  const api = useMemo(
    () =>
      new ApiClient({
        workspaceId,
        token: process.env.NEXT_PUBLIC_API_TOKEN ?? "dev",
      }),
    [workspaceId],
  );
  const live = api.isConfigured();
  const approvals = useApprovals();
  const [loading, setLoading] = useState(live);
  const [pending, setPending] = useState<Pending>(null);
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const receiptCount = useRef(0);

  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    (async () => {
      try {
        await api.bootstrapDemo();
        const rows = await api.listApprovals();
        if (!cancelled) {
          replaceApprovals(rows.map(mapApiApproval));
          setFeedback(null);
        }
      } catch (error) {
        if (!cancelled) {
          setFeedback({
            tone: "info",
            text:
              error instanceof ApiClientError
                ? `${error.message} (${error.code})`
                : "Could not load approvals from the API. Showing nothing until the backend is reachable.",
          });
          replaceApprovals([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, live]);

  const waiting = approvals.filter((entry) => entry.status === "PENDING");
  const history = approvals.filter((entry) => entry.status !== "PENDING");
  const sameAsset = waiting.every((entry) => entry.asset === waiting[0]?.asset);
  const totalWaiting = waiting.reduce((sum, entry) => sum + toNumber(entry.amount), 0);
  const earliestExpiry = [...waiting].sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))[0]?.expiresAt;

  // Derived, so a decided request never leaves a stale selection behind.
  const activeId = waiting.some((entry) => entry.id === focusId) ? focusId : (waiting[0]?.id ?? null);
  const item = waiting.find((entry) => entry.id === activeId) ?? null;
  const active = item && pending?.id === item.id ? pending : null;

  const moveFocus = (direction: 1 | -1) => {
    if (waiting.length === 0) return;
    const index = waiting.findIndex((entry) => entry.id === activeId);
    const next = waiting[(index + direction + waiting.length) % waiting.length];
    setFocusId(next.id);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(`approval-${next.id}`)?.scrollIntoView({
      block: "nearest",
      behavior: reduce ? "auto" : "smooth",
    });
  };

  // On a phone the decision panel sits below the queue, so choosing a row brings it into view.
  const selectRow = (id: string) => {
    setFocusId(id);
    if (window.matchMedia("(max-width: 1023px)").matches) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById("approval-detail")?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    }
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

  const confirm = async (
    event: FormEvent<HTMLFormElement>,
    target: ApprovalRequest,
  ) => {
    event.preventDefault();
    if (!pending) return;
    if (pending.kind === "REJECTED" && note.trim().length < 3) {
      setNoteError("Give a short reason. It is kept in the audit trail.");
      return;
    }
    const decision = pending.kind;
    const index = waiting.findIndex((entry) => entry.id === target.id);
    const successor = waiting[index + 1] ?? waiting[index - 1];

    if (!live) {
      decideApproval(target.id, decision, reviewer, note);
      receiptCount.current += 1;
      setReceipt({
        key: receiptCount.current,
        kind: decision,
        item: target,
        by: reviewer,
        at: new Date().toISOString(),
      });
      setPending(null);
      setFocusId(successor?.id ?? null);
      setFeedback({
        tone: decision === "APPROVED" ? "success" : "info",
        text:
          decision === "APPROVED"
            ? `Approved ${formatAmount(target.amount, target.asset)} to ${target.providerName}. Demo only: no payment was sent.`
            : `Rejected ${formatAmount(target.amount, target.asset)} to ${target.providerName}. No funds moved.`,
      });
      return;
    }

    try {
      const updated =
        decision === "APPROVED"
          ? await api.approve(target.id, note.trim() || undefined)
          : await api.reject(target.id, note.trim() || undefined);
      const mapped = mapApiApproval(updated);
      upsertApproval(mapped);
      receiptCount.current += 1;
      setReceipt({
        key: receiptCount.current,
        kind: decision,
        item: mapped,
        by: mapped.decidedBy ?? reviewer,
        at: mapped.decidedAt ?? new Date().toISOString(),
      });
      setPending(null);
      setFocusId(successor?.id ?? null);
      setFeedback({
        tone: decision === "APPROVED" ? "success" : "info",
        text:
          decision === "APPROVED"
            ? `Approved ${formatAmount(mapped.amount, mapped.asset)} to ${mapped.providerName}. Settlement is not wired yet — decision is recorded.`
            : `Rejected ${formatAmount(mapped.amount, mapped.asset)} to ${mapped.providerName}. No funds moved.`,
      });
    } catch (error) {
      setFeedback({
        tone: "info",
        text:
          error instanceof ApiClientError
            ? `${error.message} (${error.code})`
            : "Decision failed. Try again.",
      });
    }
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
        description={<>Each <Term id="approval" /> is a payment that a <Term id="policy" /> paused for a person. Nothing is paid until someone decides.</>}
        next="Pick a request on the left, read the amount and provider, then approve or reject."
        actions={
          <StatusBadge tone={live ? "success" : "neutral"}>
            {live ? "Live API" : "Demo data · decisions are not saved"}
          </StatusBadge>
        }
      />

      <div className="min-h-5" aria-live="polite">
        {loading ? <Notice tone="info">Loading approvals from API…</Notice> : null}
        {feedback ? <Notice tone={feedback.tone}>{feedback.text}</Notice> : null}
      </div>

      {receipt ? (
        <div key={receipt.key} className="receipt sticky top-20 z-20" role="status">
          <div>
            <div
              className={`flex items-center gap-4 rounded-3xl border p-4 shadow-raise-3 backdrop-blur-xl sm:p-5 ${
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
        </div>
      ) : null}

      {waiting.length === 0 && !loading ? (
        <Card tone="featured" className="opal-edge rise flex flex-col items-center gap-3 py-12 text-center">
          <div className="h-36 w-36" aria-hidden="true">
            <AeriMascot mood="happy" renderMode="auto" />
          </div>
          <h2 className="font-display text-2xl font-semibold tracking-tight">Queue is clear</h2>
          <p className="max-w-sm text-sm leading-relaxed text-brand-muted">
            New REVIEW requests from agents appear here the moment a policy sends them to a person.
          </p>
        </Card>
      ) : waiting.length > 0 ? (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(17rem,22rem)_minmax(0,1fr)]">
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
                      onClick={() => selectRow(entry.id)}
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

          {item ? (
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
                    onSubmit={(event) => confirm(event, item)}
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
                      onChange={(event) => setNote(event.target.value)}
                      error={noteError}
                      autoComplete="off"
                      autoFocus
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button type="submit" variant={active.kind === "APPROVED" ? "approve" : "dangerSolid"}>
                        {active.kind === "APPROVED" ? "Confirm approval" : "Confirm rejection"}
                      </Button>
                      <Button variant="secondary" onClick={cancel}>
                        Cancel
                      </Button>
                    </div>
                  </form>
                ) : (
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
                  </>
                )}
              </div>
            </article>
          ) : null}
        </div>
      ) : null}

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
    </section>
  );
}
