import { Button, Card, DecisionBadge, Notice, SelectField, StatusBadge } from "@/components/ui";
import { DECISION_META } from "@/lib/domain/decision";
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
  /** Live: calls the API. Demo: records a local review. Both are owned by the page. */
  onReview: (approve: boolean) => void;
  onPreviewSettlement: (next: DemoEvidence) => void;
  onInspect: () => void;
};

/** Step 4: the decision, its amount and reasons, and the consequence of ALLOW / REVIEW / BLOCK. */
export function DecisionStep({
  evidence,
  live,
  busy,
  canDecide = true,
  onReview,
  onPreviewSettlement,
  onInspect,
}: Props) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <DecisionBadge decision={evidence.decision} />
        <span className="text-sm font-semibold">
          {evidence.decision} · {DECISION_META[evidence.decision].label}
        </span>
        {!evidence.simulation ? <StatusBadge tone="success">API decision</StatusBadge> : null}
      </div>
      <p className="text-xl">
        {demoMoney(evidence.intent.amountCents)}{" "}
        <span className="text-sm text-brand-muted">
          {evidence.asset} on {evidence.network} · {evidence.intent.provider}
          {evidence.intent.verified ? " (verified)" : " (not verified)"} · policy v
          {evidence.policy.version}
        </span>
      </p>
      <ul className="space-y-2 text-sm">
        {evidence.reasons.map((reason) => (
          <li key={reason} className="break-words">
            {reason}
          </li>
        ))}
      </ul>

      {evidence.decision === "REVIEW" && (
        <Card tone="attention" className="space-y-3">
          <h3 className="text-lg">A person must decide.</h3>
          <p className="text-sm text-brand-muted">
            {live
              ? "This calls POST /v1/approvals/:id/approve|reject. The same row appears on the Approvals page."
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
                Your demo role cannot approve or reject. Switch to Owner or Finance admin, or open Approvals as a reviewer with decide rights.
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
        <Notice tone="danger">The request stops here. A blocked request cannot enter settlement.</Notice>
      )}

      {evidence.decision === "ALLOW" && (
        <div className="space-y-3">
          <Notice tone="success">
            Policy checks passed. Settlement is not wired yet — no payment was submitted.
          </Notice>
          {evidence.simulation ? (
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
              <option value="FAILED">Failed · inspect the failure</option>
              <option value="UNCERTAIN">Uncertain · reconcile before another attempt</option>
            </SelectField>
          ) : null}
        </div>
      )}

      <Button onClick={onInspect}>Inspect evidence →</Button>
    </div>
  );
}
