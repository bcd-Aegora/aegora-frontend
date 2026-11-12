import { Button, Card, DecisionBadge, Notice, SelectField, StatusBadge } from "@/components/ui";
import { DECISION_META } from "@/lib/domain/decision";
import { EvidencePanel } from "./EvidencePanel";
import { ReasonList } from "./ReasonList";
import {
  demoMoney,
  previewDemoSettlement,
  type DemoEvidence,
  type SettlementPreview,
} from "./simulator";

type Props = {
  evidence: DemoEvidence;
  live: boolean;
  busy: boolean;
  /** UX only — backend still enforces approvals:decide. */
  canDecide?: boolean;
  /** UX only — backend still enforces payments:execute. */
  canSettle?: boolean;
  /** True when this snapshot is not the latest history entry. */
  historical?: boolean;
  /** Live: calls the API. Demo: records a local review. Both are owned by the page. */
  onReview: (approve: boolean) => void;
  /** Live ALLOW / approved REVIEW: POST /v1/payments/settle. */
  onSettle?: () => void;
  onPreviewSettlement: (next: DemoEvidence) => void;
  onTryAnother: () => void;
  onNewPolicyVersion?: () => void;
  onReturnToLatest?: () => void;
};

/** Combined decision + evidence outcome for the Try workbench. */
export function DecisionStep({
  evidence,
  live,
  busy,
  canDecide = true,
  canSettle = true,
  historical = false,
  onReview,
  onSettle,
  onPreviewSettlement,
  onTryAnother,
  onNewPolicyVersion,
  onReturnToLatest,
}: Props) {
  const canOfferSettle =
    !historical &&
    evidence.settlement === "NOT_STARTED" &&
    (evidence.decision === "ALLOW" ||
      (evidence.decision === "REVIEW" && evidence.review === "DEMO_APPROVED"));
  return (
    <div
      className="space-y-5 motion-safe:animate-[page-in_220ms_var(--ease)_both]"
      aria-live="polite"
    >
      <div className="flex flex-wrap items-center gap-3">
        <DecisionBadge decision={evidence.decision} />
        <div>
          <p className="text-sm font-semibold tracking-tight">
            {evidence.decision} · {DECISION_META[evidence.decision].label}
          </p>
          {!evidence.simulation ? (
            <StatusBadge tone="success">API decision</StatusBadge>
          ) : null}
        </div>
      </div>

      <div className="space-y-1">
        <p className="font-display text-3xl font-semibold tracking-tight tabular-nums text-brand-indigo sm:text-4xl">
          {demoMoney(evidence.intent.amountCents)}{" "}
          <span className="text-lg font-medium text-brand-muted sm:text-xl">
            {evidence.asset}
          </span>
        </p>
        <p className="text-sm text-brand-muted">
          {evidence.network} · {evidence.intent.provider}
          {evidence.intent.verified ? " (verified)" : " (not verified)"} · policy v
          {evidence.policy.version}
        </p>
      </div>

      <ReasonList reasons={evidence.reasons} />

      {historical ? (
        <Notice tone="warning">
          Historical snapshot · read only.
          {onReturnToLatest ? (
            <>
              {" "}
              <button
                type="button"
                className="font-semibold text-brand-indigo underline-offset-2 hover:underline"
                onClick={onReturnToLatest}
              >
                Return to latest
              </button>
            </>
          ) : null}
        </Notice>
      ) : null}

      {evidence.decision === "REVIEW" && !historical && (
        <Card tone="attention" className="space-y-3">
          <h3 className="text-lg">A person must decide.</h3>
          <p className="text-sm text-brand-muted">
            {live
              ? "Your decision is recorded and this request appears on the Approvals page. Approving does not move money by itself; settlement is a separate step."
              : "Act as the human reviewer in this demo. Approval records your choice but does not change REVIEW into ALLOW or start settlement."}
          </p>
          {evidence.review === "AWAITING_HUMAN" ? (
            canDecide ? (
              <div className="flex flex-wrap gap-2">
                <Button disabled={busy} onClick={() => onReview(true)}>
                  Approve
                </Button>
                <Button variant="danger" disabled={busy} onClick={() => onReview(false)}>
                  Reject
                </Button>
              </div>
            ) : (
              <Notice tone="warning">
                Your demo role cannot approve or reject. Switch to Owner or Finance admin, or open
                Approvals as a reviewer with decide rights.
              </Notice>
            )
          ) : (
            <Notice>
              {evidence.review === "DEMO_APPROVED"
                ? "Human approval recorded. Settlement remains not started."
                : "Human rejection recorded. Settlement remains not started."}
            </Notice>
          )}
        </Card>
      )}

      {evidence.decision === "BLOCK" && (
        <Notice tone="danger">
          {evidence.reasons.some((r) => r.startsWith("DUPLICATE_REQUEST"))
            ? "Duplicate/replay blocked. The same amount, provider and network were already submitted — reuse the same idempotency key to read the original decision, or change the intent."
            : evidence.reasons.some((r) => r.startsWith("VELOCITY_LIMIT_EXCEEDED"))
              ? "Velocity limit blocked. Too many payment intents in the last hour for this agent."
              : evidence.reasons.some((r) => r.startsWith("DAILY_BUDGET_EXCEEDED"))
                ? "Daily budget blocked. Open holds plus settled spend would exceed today’s limit."
                : evidence.reasons.some((r) => r.startsWith("MONTHLY_BUDGET_EXCEEDED"))
                  ? "Monthly budget blocked. Open holds plus settled spend would exceed this month’s limit."
                  : evidence.reasons.some((r) => r.startsWith("REPEATED_FAILURES"))
                    ? "Repeated settlement failures blocked this intent. Wait for the failure window to cool, or fix the failing rail."
                    : evidence.reasons.some((r) => r.startsWith("INCIDENT_ACTIVE"))
                      ? "An active incident is blocking payments. Clear it in risk controls before trying again."
                      : "The request stops here. A blocked request cannot enter settlement."}
        </Notice>
      )}

      {evidence.decision === "ALLOW" && (
        <div className="space-y-3">
          <Notice tone="success">
            {evidence.settlement === "SETTLED"
              ? "Policy checks passed and settlement completed."
              : evidence.settlement === "FAILED"
                ? "Policy checks passed, but settlement failed. Inspect the failure before retrying."
                : evidence.settlement === "UNCERTAIN"
                  ? "Policy checks passed, but settlement state is uncertain. Reconcile before another attempt."
                  : live
                    ? "Policy checks passed. Settlement is available — the backend still gates amount, recipient and authorization."
                    : "Policy checks passed. Settlement is not started in this browser simulation."}
          </Notice>
          {evidence.simulation && !historical && evidence.settlement === "NOT_STARTED" ? (
            <SelectField
              label="Optional settlement-state preview"
              value={evidence.settlement}
              onChange={(event) =>
                onPreviewSettlement(
                  previewDemoSettlement(evidence, event.target.value as SettlementPreview),
                )
              }
            >
              <option value="NOT_STARTED">Not started</option>
              <option value="PENDING">Pending · wait for confirmation</option>
              <option value="SETTLED">Settled · stub reference recorded</option>
              <option value="FAILED">Failed · inspect the failure</option>
              <option value="UNCERTAIN">Uncertain · reconcile before another attempt</option>
            </SelectField>
          ) : null}
        </div>
      )}

      {canOfferSettle && live && onSettle ? (
        <Card className="space-y-3">
          <h3 className="text-lg">Settle this request</h3>
          <p className="text-sm text-brand-muted">
            Sends this payment to settlement. The settlement adapter is a stub in this environment,
            so no funds move on-chain unless a payment rail is configured.
          </p>
          <details className="text-xs text-brand-muted">
            <summary className="cursor-pointer font-medium">Technical detail</summary>
            <p className="mt-1">
              POST /v1/payments/settle with this payment request id. On-chain settlement needs x402
              and the PaymentManager RPC to be configured.
            </p>
          </details>
          {canSettle ? (
            <Button disabled={busy} onClick={onSettle}>
              {busy ? "Settling…" : "Settle payment"}
            </Button>
          ) : (
            <Notice tone="warning">
              Your demo role can view payments but cannot execute settlement. Switch to Owner,
              Finance admin, or Developer.
            </Notice>
          )}
        </Card>
      ) : null}

      {evidence.settlement !== "NOT_STARTED" && evidence.decision !== "BLOCK" ? (
        <Notice
          tone={
            evidence.settlement === "SETTLED"
              ? "success"
              : evidence.settlement === "FAILED" || evidence.settlement === "UNCERTAIN"
                ? "danger"
                : "warning"
          }
        >
          Settlement state: {evidence.settlement.replaceAll("_", " ").toLowerCase()}.
        </Notice>
      ) : null}

      <EvidencePanel evidence={evidence} embedded />

      <div className="flex flex-wrap gap-2">
        <Button onClick={onTryAnother}>Try another intent</Button>
        {onNewPolicyVersion ? (
          <Button variant="secondary" onClick={onNewPolicyVersion}>
            New policy version
          </Button>
        ) : null}
      </div>
    </div>
  );
}
