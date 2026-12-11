"use client";

import { ApprovalAuditDrawer } from "./ApprovalAuditDrawer";
import Link from "next/link";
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
  ButtonLink,
  Card,
  Notice,
  PageHeader,
  PermissionDenied,
  StatePanel,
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
import { DEFAULT_QUERY, forAgent, isNarrowed, listApprovals, type ListingQuery } from "./approvalListing";
import {
  replaceApprovals,
  upsertApproval,
  useApprovals,
} from "./approvalsStore";
import { DecidedList } from "./DecidedList";
import { DecisionReceipt, type Receipt } from "./DecisionReceipt";
import { describeApprovalError, type ApprovalFailure } from "./describeApprovalError";
import { mapApiApproval } from "./mapApiApproval";
import { loadApprovals } from "./loadApprovals";
import { currentDemoApprovals, demoApprovalsKey, readSavedDemoApprovals } from "./demoApprovalStore";
import { createDemoApprovals } from "./mockApprovals";
import {
  assertWalletNetworkMatches,
  type Eip1193Provider,
} from "./wallet-network";
import type { ApprovalRequest } from "./types";
import type { ApprovalViewPreset } from "./viewPresets";
import { forgetLegacyDemoModes } from "@/features/dashboard/legacyDemoMode";
import { TestPaymentLink } from "@/features/dashboard/TestPaymentLink";

type Pending = PendingDecision | null;
type Feedback = { tone: "success" | "info" | "warning" | "danger"; text: string } | null;

export function ApprovalsPage({
  reviewer,
  workspaceId = "ws_demo",
  role = "owner",
  agentFilter,
}: {
  reviewer: string;
  workspaceId?: string;
  role?: SessionRole;
  /** From `?agent=`: show only this agent's waiting requests. */
  agentFilter?: string;
}) {
  const api = useMemo(
    () =>
      new ApiClient({ workspaceId }),
    [workspaceId],
  );
  const live = api.isConfigured();
  // Sample requests only when no API is configured. A live workspace always shows its real queue.
  const isDemo = !live;
  const demoKey = demoApprovalsKey(workspaceId);
  const [demoApprovals, setDemoApprovals] = useState<ApprovalRequest[]>([]);
  const [demoReady, setDemoReady] = useState(false);
  const canRead = can(role, WorkspacePermissions.APPROVALS_READ);
  const canDecide = can(role, WorkspacePermissions.APPROVALS_DECIDE);
  const liveApprovals = useApprovals();
  const approvals = isDemo ? demoApprovals : liveApprovals;
  const [loading, setLoading] = useState(live && canRead);
  const [pending, setPending] = useState<Pending>(null);
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<ApprovalViewPreset | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [auditItem, setAuditItem] = useState<ApprovalRequest | null>(null);
  const receiptCount = useRef(0);
  // A failed load must never look like an empty queue: a reviewer would think nothing needs them.
  const [loadFailure, setLoadFailure] = useState<ApprovalFailure | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState<ListingQuery>(DEFAULT_QUERY);
  // Guards against a double click sending the same decision twice.
  const [submitting, setSubmitting] = useState(false);
  const [signingId, setSigningId] = useState<string | null>(null);

  // Hydrate demo records after mount (never during server rendering).
  // Sample requests are used only without an API; live API rows are never mixed with them.
  useEffect(() => {
    // Read browser-only demo state after mounting, outside the synchronous effect body.
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setDemoReady(false);
      setDemoApprovals(currentDemoApprovals(readSavedDemoApprovals(demoKey)));
      forgetLegacyDemoModes(workspaceId);
      setDemoReady(true);
    });
    return () => { cancelled = true; };
  }, [demoKey, workspaceId]);

  useEffect(() => {
    if (!demoReady) return;
    try {
      window.localStorage.setItem(demoKey, JSON.stringify(demoApprovals));
    } catch {
      // Browser storage is optional and never affects real approvals.
    }
  }, [demoApprovals, demoReady, demoKey]);

  const resetDemo = () => {
    setDemoApprovals(createDemoApprovals());
    setPending(null);
    setReceipt(null);
    setFocusId(null);
    setFeedback({ tone: "info", text: "Demo requests reset. Nothing was sent to the backend." });
  };

  useEffect(() => {
    // Loading is ignored while demo mode is displayed; no synchronous reset needed.
    if (!live || !canRead || isDemo) return;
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
  }, [api, live, reloadKey, canRead, isDemo]);

  const waiting = forAgent(
    approvals.filter((entry) => entry.status === "PENDING"),
    agentFilter,
  );
  const filterName = approvals.find((entry) => entry.agentId === agentFilter)?.agentName ?? "this agent";
  const history = forAgent(approvals, agentFilter).filter((entry) => entry.status !== "PENDING");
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

    if (isDemo) {
      if (Date.parse(target.expiresAt) <= Date.now()) {
        setFeedback({ tone: "warning", text: "This sample request has expired. Use Reset demo queue for fresh requests." });
        setPending(null);
        return;
      }
      setDemoApprovals((rows) => rows.map((row) =>
        row.id === target.id && row.status === "PENDING"
          ? { ...row, status: decision, decidedBy: reviewer, decidedAt: new Date().toISOString(), decisionNote: note.trim() || undefined }
          : row,
      ));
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
            ? `Approved ${formatAmount(mapped.amount, mapped.asset)} to ${mapped.providerName}. Collect the required Workspace Approver wallet signatures before submitting settlement.`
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

  const settleAfterApproval = async (target: ApprovalRequest) => {
    const transaction = await api.settlePayment(target.transactionId);
    setFeedback({
      tone: transaction.status === "SETTLED" ? "success" : "warning",
      text:
        transaction.status === "SETTLED"
          ? `Payment confirmed on chain${transaction.settlementReference ? ` · ${transaction.settlementReference}` : ""}.`
          : `Payment status is ${transaction.status}. Check transaction history before retrying.`,
    });
    setReloadKey((key) => key + 1);
  };

  const collectSignatureAndSettle = async (target: ApprovalRequest) => {
    if (isDemo || signingId) return;
    setSigningId(target.id);
    let signatureSaved = false;
    try {
      const signing = await api.getApprovalSigningData(target.id);
      const ethereum = (window as Window & { ethereum?: Eip1193Provider })
        .ethereum;
      if (!ethereum) {
        throw new Error("No browser wallet is available. Install or enable an EIP-1193 wallet.");
      }
      const accounts = await ethereum.request({ method: "eth_requestAccounts" });
      if (!Array.isArray(accounts) || typeof accounts[0] !== "string") {
        throw new Error("The wallet did not return an account.");
      }
      const signerAddress = accounts[0];
      await assertWalletNetworkMatches(
        ethereum,
        signing.typedData.domain.chainId,
      );
      const alreadySigned = signing.collected.some(
        (address) => address.toLowerCase() === signerAddress.toLowerCase(),
      );
      if (alreadySigned) {
        signatureSaved = true;
        if (signing.collected.length < signing.threshold) {
          setFeedback({
            tone: "info",
            text: `This wallet has already signed (${signing.collected.length}/${signing.threshold}). More Workspace Approvers must sign before settlement.`,
          });
          setReloadKey((key) => key + 1);
          return;
        }
        await settleAfterApproval(target);
        return;
      }
      const signature = await ethereum.request({
        method: "eth_signTypedData_v4",
        params: [signerAddress, JSON.stringify(signing.typedData)],
      });
      if (typeof signature !== "string") {
        throw new Error("The wallet did not return a signature.");
      }
      const progress = await api.submitApprovalSignature(target.id, {
        signerAddress,
        signature,
      });
      signatureSaved = true;
      if (progress.collected < progress.threshold) {
        setFeedback({
          tone: "info",
          text: `Wallet signature saved (${progress.collected}/${progress.threshold}). More Workspace Approvers must sign before settlement.`,
        });
        setReloadKey((key) => key + 1);
        return;
      }

      await settleAfterApproval(target);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "The request failed.";
      setFeedback({
        tone: "warning",
        text: signatureSaved
          ? `Signature saved, but settlement was not confirmed: ${detail} Check transaction history before retrying.`
          : `No signature was saved: ${detail}`,
      });
    } finally {
      setSigningId(null);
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
      if (auditItem) return;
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

  const queueLoading = isDemo ? !demoReady : loading;
  const queueFailure = isDemo ? null : loadFailure;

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
          <StatusBadge tone={isDemo ? "neutral" : "success"}>
            {isDemo ? "Demo approvals · browser only" : "Live API"}
          </StatusBadge>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {isDemo && demoReady ? (
          <Button variant="secondary" onClick={resetDemo}>Reset demo queue</Button>
        ) : null}
        {isDemo ? (
          <p className="text-sm text-brand-muted">Sample requests only. Decisions are saved in this browser, never sent to the backend.</p>
        ) : null}
      </div>

      <div className="min-h-5" aria-live="polite">
        {queueLoading ? <Notice tone="info">{isDemo ? "Loading sample approvals…" : "Loading approvals from API…"}</Notice> : null}
        {feedback ? <Notice tone={feedback.tone}>{feedback.text}</Notice> : null}
        {queueFailure && !queueLoading ? (
          <StatePanel
            kind={queueFailure.kind}
            title={
              queueFailure.kind === "dependency"
                ? "Approval queue unavailable"
                : queueFailure.kind === "permission"
                  ? "Approval access is restricted"
                  : "Approval queue needs attention"
            }
            description={queueFailure.text}
            action={queueFailure.kind === "dependency" && queueFailure.retryable ? (
              <Button variant="secondary" className="mt-2" onClick={() => setReloadKey((key) => key + 1)}>
                Try again
              </Button>
            ) : undefined}
          />
        ) : null}
      </div>

      {agentFilter ? (
        <Notice tone="info">
          Showing only {filterName}.{" "}
          <Link href="/approvals" className="font-semibold underline underline-offset-4">
            Show all
          </Link>
        </Notice>
      ) : null}

      {receipt ? (
        <DecisionReceipt
          key={receipt.key}
          receipt={receipt}
          onOpenAudit={isDemo ? undefined : setAuditItem}
        />
      ) : null}

      {queueFailure && !queueLoading && waiting.length === 0 ? null : agentFilter && waiting.length === 0 && !queueLoading ? (
        <Card className="flex flex-col items-center gap-3 py-10 text-center">
          <h2 className="font-display text-2xl font-semibold tracking-tight">Nothing waiting for this agent</h2>
          <ButtonLink href="/approvals" variant="secondary">
            Show all requests
          </ButtonLink>
        </Card>
      ) : waiting.length === 0 && !queueLoading ? (
        <Card tone="featured" className="opal-edge rise flex flex-col items-center gap-3 py-12 text-center">
          <div className="h-36 w-36" aria-hidden="true">
            <AeriMascot mood="happy" renderMode="auto" />
          </div>
          <h2 className="font-display text-2xl font-semibold tracking-tight">Queue is clear</h2>
          <p className="max-w-sm text-sm leading-relaxed text-brand-muted">
            When a spending rule sends a payment to a person, it waits here until someone approves or rejects it.
            {live ? " To see how a review works, send a test payment that needs one." : null}
          </p>
          {live ? <TestPaymentLink role={role} /> : null}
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
                onReplace={setQuery}
                counts={counts}
                shown={visible.length}
                narrowed={isNarrowed(query) || query.sort !== "DEFAULT"}
                onClear={() => setQuery(DEFAULT_QUERY)}
                canDecide={canDecide}
                activePreset={activePreset}
                onPreset={setActivePreset}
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
              demo={isDemo}
              onNoteChange={setNote}
              onBegin={(kind) => begin(item.id, kind)}
              onCancel={cancel}
              onConfirm={(event) => confirm(event, item)}
            />
          ) : null}
        </div>
      ) : null}

      {queueFailure && !queueLoading && approvals.length === 0 ? null : (
        <DecidedList
          history={history}
          onOpenAudit={isDemo ? undefined : setAuditItem}
          onCollectSignature={isDemo ? undefined : collectSignatureAndSettle}
          signingId={signingId}
        />
      )}
      {!isDemo && auditItem ? (
        <ApprovalAuditDrawer
          key={auditItem.id}
          item={auditItem}
          api={api}
          onClose={() => setAuditItem(null)}
        />
      ) : null}
    </section>
  );
}
