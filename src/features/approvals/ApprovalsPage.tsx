"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { AeriMascot } from "@/components/aeri/AeriMascot";
import {
  Button,
  Card,
  Notice,
  PageHeader,
  PermissionDenied,
  StatusBadge,
  Term,
} from "@/components/ui";
import { ApiClient, ApiClientError } from "@/lib/api/client";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { formatAmount, toNumber } from "@/lib/format";
import { ApprovalDetail, type PendingDecision } from "./ApprovalDetail";
import { ApprovalQueue } from "./ApprovalQueue";
import { ApprovalToolbar } from "./ApprovalToolbar";
import { DEFAULT_QUERY, isNarrowed, listApprovals, type ListingQuery } from "./approvalListing";
import {
  decideApproval,
  replaceApprovals,
  upsertApproval,
  useApprovals,
} from "./approvalsStore";
import { DecidedList } from "./DecidedList";
import { DecisionReceipt, type Receipt } from "./DecisionReceipt";
import { describeApprovalError, type ApprovalFailure } from "./describeApprovalError";
import { mapApiApproval } from "./mapApiApproval";
import { loadApprovals } from "./loadApprovals";
import type { ApprovalRequest } from "./types";

type Pending = PendingDecision | null;
type Feedback = { tone: "success" | "info" | "warning" | "danger"; text: string } | null;

export function ApprovalsPage({
  reviewer,
  workspaceId = "ws_demo",
  role = "owner",
}: {
  reviewer: string;
  workspaceId?: string;
  role?: SessionRole;
}) {
  const api = useMemo(
    () =>
      new ApiClient({ workspaceId }),
    [workspaceId],
  );
  const live = api.isConfigured();
  const canRead = can(role, WorkspacePermissions.APPROVALS_READ);
  const canDecide = can(role, WorkspacePermissions.APPROVALS_DECIDE);
  const approvals = useApprovals();
  const [loading, setLoading] = useState(live && canRead);
  const [pending, setPending] = useState<Pending>(null);
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const receiptCount = useRef(0);
  // A failed load must never look like an empty queue: a reviewer would think nothing needs them.
  const [loadFailure, setLoadFailure] = useState<ApprovalFailure | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState<ListingQuery>(DEFAULT_QUERY);
  // Guards against a double click sending the same decision twice.
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!live || !canRead) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        await api.bootstrapDemo();
        const rows = await loadApprovals(api);
        if (!cancelled) {
          replaceApprovals(rows);
          setFeedback(null);
          setLoadFailure(null);
        }
      } catch (error) {
        if (!cancelled) {
          setLoadFailure(describeApprovalError(error, "load"));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, live, reloadKey, canRead]);

  const waiting = approvals.filter((entry) => entry.status === "PENDING");
  const history = approvals.filter((entry) => entry.status !== "PENDING");
  const sameAsset = waiting.every((entry) => entry.asset === waiting[0]?.asset);
  const totalWaiting = waiting.reduce((sum, entry) => sum + toNumber(entry.amount), 0);
  const earliestExpiry = [...waiting].sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))[0]?.expiresAt;

  // Derived, so a decided request never leaves a stale selection behind.
  const visible = useMemo(() => listApprovals(waiting, query), [waiting, query]);
  const counts = {
    all: waiting.length,
    flagged: waiting.filter((entry) => entry.riskFlags.length > 0).length,
    clear: waiting.filter((entry) => entry.riskFlags.length === 0).length,
  };
  const activeId = visible.some((entry) => entry.id === focusId) ? focusId : (visible[0]?.id ?? null);
  const item = visible.find((entry) => entry.id === activeId) ?? null;
  const active = item && pending?.id === item.id ? pending : null;

  const moveFocus = (direction: 1 | -1) => {
    if (visible.length === 0) return;
    const index = visible.findIndex((entry) => entry.id === activeId);
    const next = visible[(index + direction + visible.length) % visible.length];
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
    if (!pending || submitting) return;
    if (pending.kind === "REJECTED" && note.trim().length < 3) {
      setNoteError("Give a short reason. It is kept in the audit trail.");
      return;
    }
    const decision = pending.kind;
    const index = visible.findIndex((entry) => entry.id === target.id);
    const successor = visible[index + 1] ?? visible[index - 1];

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

    setSubmitting(true);
    try {
      const updated =
        decision === "APPROVED"
          ? await api.approve(target.id, note.trim() || undefined)
          : await api.reject(target.id, note.trim() || undefined);
      // The decision response carries ids only, so keep the names already shown for this row.
      const mapped = {
        ...mapApiApproval(updated),
        agentName: target.agentName,
        providerName: target.providerName,
        serviceName: target.serviceName,
        providerVerified: target.providerVerified,
      };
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
            ? `Approved ${formatAmount(mapped.amount, mapped.asset)} to ${mapped.providerName}. The decision is recorded. Settlement is a separate step and uses a stub adapter in this build, so no funds moved.`
            : `Rejected ${formatAmount(mapped.amount, mapped.asset)} to ${mapped.providerName}. No funds moved.`,
      });
    } catch (error) {
      const failure = describeApprovalError(error, "decide");
      setFeedback({ tone: failure.tone, text: failure.text });
      // A stale or denied decision cannot succeed on retry, so close the form and re-sync the queue.
      if (!failure.retryable) {
        setPending(null);
        if (error instanceof ApiClientError && error.status !== 401 && error.status !== 403) {
          setReloadKey((key) => key + 1);
        }
      }
    } finally {
      setSubmitting(false);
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
      else if (key === "a" && activeId && canDecide) begin(activeId, "APPROVED");
      else if (key === "r" && activeId && canDecide) begin(activeId, "REJECTED");
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!canRead) {
    return (
      <PermissionDenied title="Approvals are not available for this role">
        <p>
          Your current demo role cannot view the approval queue. Switch to Owner, Finance admin, or
          Reviewer.
        </p>
      </PermissionDenied>
    );
  }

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
        {loadFailure && !loading ? (
          <Notice tone={loadFailure.tone}>
            <p>{loadFailure.text}</p>
            {loadFailure.retryable ? (
              <Button variant="secondary" className="mt-2" onClick={() => setReloadKey((key) => key + 1)}>
                Try again
              </Button>
            ) : null}
          </Notice>
        ) : null}
      </div>

      {receipt ? <DecisionReceipt key={receipt.key} receipt={receipt} /> : null}

      {loadFailure && !loading && waiting.length === 0 ? null : waiting.length === 0 && !loading ? (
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
          <ApprovalQueue
            waiting={waiting}
            visible={visible}
            toolbar={
              <ApprovalToolbar
                query={query}
                onChange={(patch) => setQuery((current) => ({ ...current, ...patch }))}
                counts={counts}
                narrowed={isNarrowed(query)}
                onClear={() => setQuery((current) => ({ ...current, search: "", risk: "ALL" }))}
              />
            }
            activeId={activeId}
            totalWaiting={totalWaiting}
            sameAsset={sameAsset}
            earliestExpiry={earliestExpiry}
            onSelect={selectRow}
          />

          {item ? (
            <ApprovalDetail
              key={item.id}
              item={item}
              active={active}
              note={note}
              noteError={noteError}
              submitting={submitting}
              canDecide={canDecide}
              onNoteChange={setNote}
              onBegin={(kind) => begin(item.id, kind)}
              onCancel={cancel}
              onConfirm={(event) => confirm(event, item)}
            />
          ) : null}
        </div>
      ) : null}

      {loadFailure && !loading && approvals.length === 0 ? null : (
        <DecidedList history={history} />
      )}
    </section>
  );
}
