"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button, ButtonLink, Modal, Notice } from "@/components/ui";
import { ApiClient } from "@/lib/api/client";
import type {
  ApiPolicyReconciliationPreview,
  ApiPolicyReconciliationResult,
} from "@/lib/api/types";
import { describeApiError } from "@/lib/api/describeApiError";
import type { ApiPolicyRules } from "@/lib/api/types";
import { PolicyCard } from "./PolicyCard";
import type { Draft, DraftErrors } from "./policyDraft";
import type { RowState } from "./policyListing";
import { PublishPolicyForm } from "./PublishPolicyForm";
import type { AgentPolicy } from "./types";

export type ModalFeedback = {
  tone: "success" | "danger" | "info" | "warning";
  text: string;
} | null;

/** @deprecated Use ModalFeedback. Kept so older imports keep typechecking during the rename. */
export type DrawerFeedback = ModalFeedback;

type Props = {
  workspaceId: string;
  policy: AgentPolicy;
  state: RowState | undefined;
  /** UX only; the backend still enforces policies:write. */
  canWrite: boolean;
  /** The API rules a new version would be built on; null in demo mode. */
  basedOn: ApiPolicyRules | null;
  /** A publish for this agent is in flight. */
  busy: boolean;
  editing: boolean;
  draft: Draft;
  errors: DraftErrors;
  dirty: boolean;
  feedback: ModalFeedback;
  /** Just-created agent: frame this as the first budget, not an ordinary edit. */
  firstRules?: boolean;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onDraftChange: (draft: Draft) => void;
  onValidate: () => boolean;
  onPublish: () => void;
  onRetry: () => void;
  onClose: () => void;
};

/** Brings a message that has just appeared into view, wherever the panel is scrolled to. */
function useReveal(value: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (value) ref.current?.scrollIntoView({ block: "nearest" });
  }, [value]);
  return ref;
}

/** One agent's rules in the shared console Modal. Mount it per agent (key by agentId) so local state never leaks. */
export function PolicyModal({
  workspaceId,
  policy,
  state,
  canWrite,
  basedOn,
  busy,
  editing,
  draft,
  errors,
  dirty,
  feedback,
  firstRules = false,
  onStartEdit,
  onCancelEdit,
  onDraftChange,
  onValidate,
  onPublish,
  onRetry,
  onClose,
}: Props) {
  const api = useMemo(
    () => new ApiClient({ workspaceId, timeoutMs: 120_000 }),
    [workspaceId],
  );
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const discardRef = useReveal(confirmingDiscard);
  const feedbackRef = useReveal(feedback);
  const [reconciliationOpen, setReconciliationOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [reconciling, setReconciling] = useState(false);
  const [preview, setPreview] = useState<ApiPolicyReconciliationPreview | null>(null);
  const [reconciliationResult, setReconciliationResult] =
    useState<ApiPolicyReconciliationResult | null>(null);
  const [reconciliationError, setReconciliationError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  /**
   * Closing with unsaved edits asks first. While a publish is in flight the panel stays: it can no
   * longer be discarded, and the API client gives up on a request after a few seconds.
   */
  const requestClose = () => {
    if (busy || reconciling) return;
    if (editing && dirty) setConfirmingDiscard(true);
    else onClose();
  };
  /** Any step forward or back in the form answers an unanswered "discard?" question. */
  const andDismiss = (action: () => void) => () => {
    setConfirmingDiscard(false);
    action();
  };
  const openReconciliation = async () => {
    setReconciliationOpen(true);
    setPreview(null);
    setReconciliationResult(null);
    setReconciliationError(null);
    setConfirmed(false);
    setPreviewLoading(true);
    try {
      setPreview(await api.getPolicyReconciliationPreview(policy.agentId));
    } catch (error) {
      setReconciliationError(
        describeApiError(error, {
          mode: "loading",
          subject: "on-chain policy limits",
        }).text,
      );
    } finally {
      setPreviewLoading(false);
    }
  };
  const reconcile = async () => {
    if (!preview || preview.disposition !== "READY" || !confirmed || reconciling) return;
    setReconciling(true);
    setReconciliationError(null);
    try {
      setReconciliationResult(
        await api.reconcilePolicyLimits(policy.agentId, {
          policyId: preview.policyId,
          policyVersion: preview.policyVersion,
          policyHash: preview.policyHash,
        }),
      );
    } catch (error) {
      setReconciliationError(
        error instanceof Error && error.name === "TimeoutError"
          ? "The result could not be confirmed before the request timed out. Do not retry blindly; reload the preview to read the current Registry values."
          : error instanceof Error && !(error.name === "ApiClientError")
            ? "The result could not be confirmed. Do not retry blindly; reload the preview to read the current Registry values."
            : describeApiError(error, {
                mode: "saving",
                subject: "on-chain policy limits",
              }).text,
      );
    } finally {
      setReconciling(false);
    }
  };

  return (
    <Modal
      label={firstRules ? `Set first spending rules for ${policy.agentName}` : `Spending rules for ${policy.agentName}`}
      width="lg"
      onRequestClose={requestClose}
      onClosed={onClose}
    >
      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wide text-brand-muted uppercase">
              {firstRules ? "First spending rules" : "Spending rules"}
            </p>
            <p className="mt-1 truncate font-display text-lg font-semibold tracking-tight text-ink sm:text-xl">
              {policy.agentName}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            {!editing ? (
              <ButtonLink href={`/agents/${policy.agentId}`} variant="ghost">
                View agent
              </ButtonLink>
            ) : null}
            {canWrite &&
            !editing &&
            policy.agentStatus !== "REVOKED" &&
            api.isConfigured() ? (
              <Button
                variant="secondary"
                disabled={busy || reconciling}
                onClick={() => void openReconciliation()}
              >
                Reconcile on-chain limits
              </Button>
            ) : null}
            <Button variant="secondary" disabled={busy || reconciling} onClick={requestClose}>
              Close
            </Button>
          </div>
        </div>

        {firstRules && editing && !busy ? (
          <Notice tone="info">
            <strong className="font-semibold">{policy.agentName}</strong> is created. Set its daily budget and review
            threshold so it can ask to pay — until then, nothing it requests can settle.
          </Notice>
        ) : null}

        {confirmingDiscard && editing && !busy ? (
          <div ref={discardRef}>
            <Notice tone="warning">
              <p>You have unsaved changes. Close and discard them?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button onClick={onClose}>Discard changes</Button>
                <Button variant="secondary" onClick={() => setConfirmingDiscard(false)}>
                  Keep editing
                </Button>
              </div>
            </Notice>
          </div>
        ) : null}

        {feedback ? (
          <div ref={feedbackRef}>
            <Notice tone={feedback.tone}>{feedback.text}</Notice>
          </div>
        ) : null}

        {state?.kind === "loading" ? (
          <Notice tone="info">Loading this agent&apos;s spending rules…</Notice>
        ) : state?.kind === "failed" ? (
          <Notice tone={state.failure.tone}>
            <p>{state.failure.text}</p>
            {state.failure.retryable ? (
              <Button variant="secondary" className="mt-2" onClick={onRetry}>
                Try again
              </Button>
            ) : null}
          </Notice>
        ) : (
          <PolicyCard
            policy={policy}
            canWrite={canWrite}
            hideTitle
            onStartEdit={andDismiss(onStartEdit)}
            form={
              editing ? (
                <PublishPolicyForm
                  policy={policy}
                  basedOn={basedOn}
                  busy={busy}
                  draft={draft}
                  errors={errors}
                  onDraftChange={onDraftChange}
                  onValidate={onValidate}
                  onPublish={andDismiss(onPublish)}
                  onCancel={andDismiss(onCancelEdit)}
                />
              ) : null
            }
          />
        )}

        {reconciliationOpen ? (
          <section className="space-y-3 rounded-2xl border border-ink/10 bg-brand-pearl/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold">Policy limits reconciliation</h3>
              <Button
                variant="ghost"
                disabled={reconciling}
                onClick={() => setReconciliationOpen(false)}
              >
                Close
              </Button>
            </div>
            {previewLoading ? (
              <Notice tone="info">Reading the current Registry state…</Notice>
            ) : null}
            {reconciliationError ? (
              <Notice tone="danger">{reconciliationError}</Notice>
            ) : null}
            {preview ? (
              <>
                <dl className="grid gap-2 text-sm sm:grid-cols-2">
                  <Fact label="Agent" value={policy.agentName} />
                  <Fact label="Backend policy" value={`v${preview.policyVersion}`} />
                  <Fact
                    label="Chain / Registry"
                    value={
                      preview.chainId === null
                        ? "Unavailable"
                        : `${preview.chainId} · ${preview.registryAddress ?? "Registry unavailable"}`
                    }
                  />
                  <Fact label="Asset" value={preview.asset ?? "Unavailable"} />
                  <Fact
                    label="On-chain anchor"
                    value={
                      preview.anchorExists === null
                        ? "Not read"
                        : preview.anchorExists
                          ? `v${preview.anchorVersion}${preview.anchorRevoked ? " (revoked)" : ""}`
                          : "Missing"
                    }
                  />
                  <Fact
                    label="On-chain anchor hash"
                    value={preview.anchorPolicyHash ?? "Not read"}
                  />
                  <Fact
                    label="On-chain limits"
                    value={
                      preview.currentLimitsConfigured === null
                        ? "Not read"
                        : preview.currentLimitsConfigured
                          ? `Hard ${preview.currentHardLimitBaseUnits}; autonomous ${preview.currentAutonomousLimitBaseUnits}`
                          : "Not configured"
                    }
                  />
                  <Fact
                    label="Policy limits"
                    value={`Hard ${preview.expectedHardLimitBaseUnits}; autonomous ${preview.expectedAutonomousLimitBaseUnits}`}
                  />
                </dl>
                {preview.disposition === "BLOCKED" ? (
                  <Notice tone="warning">
                    Reconciliation blocked. {preview.reason ?? "The Registry does not match the active policy."}
                  </Notice>
                ) : preview.disposition === "ALREADY_MATCHED" ? (
                  <Notice tone="success">
                    The on-chain policy anchor and limits already match. No transaction is needed.
                  </Notice>
                ) : (
                  <>
                    <Notice tone="info">
                      This will update only the Agent&apos;s spending limits. It will not publish a policy version or call
                      <code className="mx-1">anchorPolicy</code>.
                    </Notice>
                    <label className="flex items-start gap-2 text-sm leading-relaxed">
                      <input
                        type="checkbox"
                        checked={confirmed}
                        disabled={reconciling}
                        onChange={(event) => setConfirmed(event.currentTarget.checked)}
                      />
                      <span>
                        I reviewed the Agent, policy version, asset and Registry values, and confirm this limits-only
                        reconciliation.
                      </span>
                    </label>
                    <Button disabled={!confirmed || reconciling} onClick={() => void reconcile()}>
                      {reconciling ? "Waiting for Registry confirmation…" : "Confirm and reconcile"}
                    </Button>
                  </>
                )}
              </>
            ) : null}
            {reconciling ? (
              <Notice tone="info">
                PENDING: waiting for the limits transaction to be confirmed and read back from the Registry.
              </Notice>
            ) : null}
            {reconciliationResult ? (
              <Notice
                tone={
                  reconciliationResult.status === "SUCCEEDED"
                    ? "success"
                    : reconciliationResult.status === "BLOCKED"
                      ? "warning"
                      : "danger"
                }
              >
                <p>
                  {reconciliationResult.status}: {reconciliationResult.verificationStatus} verification.
                </p>
                <p className="mt-1 text-xs">
                  Limits transaction: {reconciliationResult.limitsTransactionStatus}
                  {reconciliationResult.verifiedAt
                    ? ` · Verified at ${reconciliationResult.verifiedAt}`
                    : ""}
                </p>
                {reconciliationResult.limitsTxHash ? (
                  <p className="mt-1 break-all font-mono text-xs">
                    Limits transaction: {reconciliationResult.limitsTxHash}
                  </p>
                ) : null}
                {reconciliationResult.errorDetails ? (
                  <p className="mt-1">{reconciliationResult.errorDetails}</p>
                ) : null}
              </Notice>
            ) : null}
          </section>
        ) : null}
      </div>
    </Modal>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-brand-muted">{label}</dt>
      <dd className="break-all font-mono text-xs">{value}</dd>
    </div>
  );
}
