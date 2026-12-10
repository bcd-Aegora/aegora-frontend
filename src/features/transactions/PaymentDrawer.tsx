"use client";

import Link from "@/components/ui/HardLink";
import { useEffect, useState } from "react";
import {
  Button,
  DecisionBadge,
  Drawer,
  Facts,
  Notice,
  StatePanel,
  StatusBadge,
  Timeline,
  type TimelineStep,
} from "@/components/ui";
import { ApiClientError, type ApiClient } from "@/lib/api/client";
import { describeApiError } from "@/lib/api/describeApiError";
import { REASON_COPY } from "@/lib/domain/decision";
import { formatAmount, formatUtc } from "@/lib/format";
import { UNKNOWN_SETTLEMENT_NOTICE } from "./journeyState";
import { mapAuditTimeline, type TimelineItem } from "./mapAuditTimeline";
import { OUTCOME_LABEL, OUTCOME_MONEY, OUTCOME_TONE } from "./outcome";
import { drawerFacts, type PaymentEvidence } from "./paymentDrawerModel";
import { buildTimeline } from "./timeline";
import { groupTimelineByStage, TIMELINE_STAGE_LABELS } from "./timelineStages";
import type { Transaction } from "./types";

type Loaded =
  | { status: "loading" }
  | { status: "ready"; steps: TimelineItem[] | null; evidence: PaymentEvidence; notices: string[] }
  | { status: "failed"; message: string; evidence: PaymentEvidence; notices: string[] };

const NO_EVIDENCE: PaymentEvidence = { receipt: null, approval: null };

/** A 404 is the normal "none yet" answer (BLOCK, unsettled); anything else is a real failure worth saying. */
function evidenceFailure(result: PromiseSettledResult<unknown>, subject: string, consequence: string): string | null {
  if (result.status === "fulfilled") return null;
  if (result.reason instanceof ApiClientError && result.reason.status === 404) return null;
  const failure = describeApiError(result.reason, { mode: "loading", subject });
  return `${failure.text} ${consequence}`;
}

function toTimelineStep(item: TimelineItem): TimelineStep {
  return "title" in item
    ? item
    : {
        id: item.id,
        title: item.label,
        state: "unknown",
        detail: item.at ? formatUtc(item.at) : undefined,
      };
}

/** One payment's decision, reasons, approval, settlement and receipt. Mount per payment (key by id). */
export function PaymentDrawer({
  tx,
  api,
  live,
  onClose,
}: {
  tx: Transaction;
  api: ApiClient;
  live: boolean;
  onClose: () => void;
}) {
  const fetchable = live && Boolean(tx.paymentRequestId);
  const [state, setState] = useState<Loaded>(
    fetchable ? { status: "loading" } : { status: "ready", steps: null, evidence: NO_EVIDENCE, notices: [] },
  );

  useEffect(() => {
    if (!fetchable || !tx.paymentRequestId) return;
    const paymentRequestId = tx.paymentRequestId;
    let cancelled = false;
    (async () => {
      // The timeline is required. A missing receipt (BLOCK, unsettled) or approval is a normal state.
      const [timeline, receipt, approval] = await Promise.allSettled([
        api.getAuditTimeline(paymentRequestId),
        api.getReceiptByPaymentRequest(paymentRequestId),
        tx.approvalId ? api.getApproval(tx.approvalId) : Promise.resolve(null),
      ]);
      if (cancelled) return;
      const evidence: PaymentEvidence = {
        receipt: receipt.status === "fulfilled" ? receipt.value : null,
        approval: approval.status === "fulfilled" ? approval.value : null,
      };
      const notices = [
        evidenceFailure(receipt, "receipt", "Receipt details could not be loaded; the hash and anchor below may be missing."),
        evidenceFailure(approval, "approval", "Approval details could not be loaded; the approver and decision below may be missing."),
      ].filter((text): text is string => text !== null);
      if (timeline.status === "fulfilled") {
        setState({ status: "ready", steps: mapAuditTimeline(timeline.value), evidence, notices });
      } else {
        const failure = describeApiError(timeline.reason, { mode: "loading", subject: "audit trail" });
        setState({ status: "failed", message: failure.text, evidence, notices });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, fetchable, tx.paymentRequestId, tx.approvalId]);

  const evidence = state.status === "loading" ? NO_EVIDENCE : state.evidence;
  const fromAuditLog = state.status === "ready" && state.steps !== null;
  const steps = state.status === "ready" && state.steps ? state.steps : buildTimeline(tx);
  const groups = groupTimelineByStage(steps);

  const primaryHref =
    tx.approvalId && tx.outcome === "AWAITING_APPROVAL"
      ? "/approvals"
      : evidence.receipt || tx.txHash
        ? "/trust"
        : tx.agentId
          ? `/agents/${tx.agentId}`
          : "/agents";
  const primaryLabel =
    tx.approvalId && tx.outcome === "AWAITING_APPROVAL"
      ? "Decide in Approvals"
      : evidence.receipt || tx.txHash
        ? "See receipt evidence"
        : `Open ${tx.agentName}`;

  return (
    <Drawer label={`Payment ${tx.id}`} onRequestClose={onClose} onClosed={onClose} width="lg">
      <div className="flex min-h-full flex-col">
        <div className="min-h-0 flex-1 space-y-6 p-5 sm:p-7">
          <header className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2">
                <DecisionBadge decision={tx.decision} />
                <StatusBadge tone={OUTCOME_TONE[tx.outcome]}>{OUTCOME_LABEL[tx.outcome]}</StatusBadge>
              </p>
              <h2 className="mt-2 font-display text-xl font-semibold break-words">
                {tx.agentName} → {tx.providerName}
              </h2>
              <p className="text-sm text-brand-muted">
                {formatAmount(tx.amount, tx.asset)} on {tx.network} · {formatUtc(tx.requestedAt)}
              </p>
            </div>
          </header>

          <p className="text-sm font-semibold">{OUTCOME_MONEY[tx.outcome]}</p>

          {tx.outcome === "UNKNOWN_SETTLEMENT" ? (
            <StatePanel
              kind="unknown_settlement"
              title={UNKNOWN_SETTLEMENT_NOTICE.title}
              description={UNKNOWN_SETTLEMENT_NOTICE.description}
            />
          ) : null}

          {tx.reasonCodes.length > 0 ? (
            <section aria-label="Why this decision">
              <h3 className="mb-2 font-display text-base font-semibold">Why</h3>
              <ul className="grid gap-1 text-sm">
                {tx.reasonCodes.map((code) => (
                  <li key={code}>{REASON_COPY[code] ?? code}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {state.status !== "loading"
            ? state.notices.map((text) => (
                <Notice key={text} tone="warning">
                  {text}
                </Notice>
              ))
            : null}

          <Facts items={drawerFacts(tx, evidence)} />

          <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold text-brand-indigo">
            {tx.approvalId && tx.outcome === "AWAITING_APPROVAL" ? (
              <Link href="/approvals" className="underline underline-offset-2">
                Decide in Approvals
              </Link>
            ) : null}
            <Link href={tx.agentId ? `/agents/${tx.agentId}` : "/agents"} className="underline underline-offset-2">
              {tx.agentName}
            </Link>
            {evidence.receipt || tx.txHash ? (
              <Link href="/trust" className="underline underline-offset-2">
                See receipt evidence
              </Link>
            ) : null}
          </div>

          <section aria-label="Audit timeline">
            <h3 className="mb-3 font-display text-base font-semibold">Audit timeline</h3>
            {state.status === "loading" ? (
              <p className="text-sm text-brand-muted" role="status">
                Loading audit trail…
              </p>
            ) : (
              <>
                {state.status === "failed" ? (
                  <Notice tone="warning">{state.message} Showing a reconstructed trail from the ledger row.</Notice>
                ) : null}
                <div className="grid gap-5">
                  {groups.map((group) => (
                    <section key={group.stage} aria-label={TIMELINE_STAGE_LABELS[group.stage]}>
                      <h3 className="mb-2 text-xs font-semibold tracking-wide text-brand-muted">
                        {TIMELINE_STAGE_LABELS[group.stage]}
                      </h3>
                      <Timeline
                        label={`${TIMELINE_STAGE_LABELS[group.stage]} audit timeline for ${tx.id}`}
                        steps={group.items.map(toTimelineStep)}
                      />
                    </section>
                  ))}
                </div>
              </>
            )}
            {state.status !== "loading" && !fromAuditLog ? (
              <p className="mt-3 text-xs text-brand-muted">
                {live
                  ? "This trail is reconstructed from the ledger row, not read from the audit log."
                  : "Demo data: this trail is reconstructed, not read from the audit log."}
              </p>
            ) : null}
          </section>
        </div>

        <footer className="sticky bottom-0 flex flex-wrap items-center gap-2 bg-brand-pearl/90 px-5 py-4 shadow-[0_-14px_28px_-18px_#192b784d] backdrop-blur-md sm:px-7">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Link
            href={primaryHref}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-indigo px-4 text-sm font-semibold text-white"
          >
            {primaryLabel}
          </Link>
        </footer>
      </div>
    </Drawer>
  );
}
