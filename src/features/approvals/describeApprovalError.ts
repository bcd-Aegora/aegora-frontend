import { ApiClientError } from "@/lib/api/client";

export type ApprovalFailure = {
  kind: "permission" | "warning" | "dependency";
  tone: "danger" | "warning";
  text: string;
  /** Only a dependency failure is worth retrying; a denied or stale decision is not. */
  retryable: boolean;
};

/**
 * Turns an API failure into copy a reviewer can act on. UX only: the backend decides
 * who may approve and whether a request is still decidable.
 */
export function describeApprovalError(error: unknown, action: "load" | "decide"): ApprovalFailure {
  if (error instanceof ApiClientError) {
    const ref = error.correlationId ? ` Reference ${error.correlationId}.` : "";
    if (error.status === 401) {
      return { kind: "warning", tone: "warning", retryable: false, text: `Your session has expired. Sign in again to continue.${ref}` };
    }
    if (error.status === 403) {
      return {
        kind: "permission",
        tone: "danger",
        retryable: false,
        text:
          action === "decide"
            ? `You do not have permission to decide this request. Ask a workspace owner or approver. Nothing was paid.${ref}`
            : `You do not have permission to view approvals in this workspace.${ref}`,
      };
    }
    // The backend uses one code for "no wallet linked" and "wrong signature"; only the message tells them apart.
    if (error.code === "APPROVAL_SIGNATURE_INVALID" && /link your approval wallet/i.test(error.message)) {
      return {
        kind: "warning",
        tone: "warning",
        retryable: false,
        text: `You have no approval wallet linked. Link one in Settings → Approval wallet, then approve again. Nothing was paid.${ref}`,
      };
    }
    if (error.code === "APPROVAL_SIGNATURE_INVALID") {
      return {
        kind: "warning",
        tone: "danger",
        retryable: true,
        text: `Your wallet signature did not match your linked approval wallet or the signing payload. Make sure MetaMask is using your linked wallet and try again.${ref}`,
      };
    }
    if (error.code === "APPROVER_NOT_REGISTERED") {
      return {
        kind: "warning",
        tone: "warning",
        retryable: true,
        text: `Your linked wallet is not yet active as an on-chain approver for this workspace. Check Settings → Approval wallet and retry shortly.${ref}`,
      };
    }
    if (error.code === "DECISION_STALE" || error.message.includes("DECISION_STALE")) {
      return {
        kind: "warning",
        tone: "warning",
        retryable: false,
        text: `The approval signing window (60 minutes) has expired. Refresh and sign a fresh payload to continue.${ref}`,
      };
    }
    if (error.code.startsWith("CHAIN_SYNC_")) {
      return {
        kind: "dependency",
        tone: "warning",
        retryable: true,
        text: `On-chain Registry sync is not ready yet (${error.code}). Wait a moment or check chain-sync jobs, then retry.${ref}`,
      };
    }
    if (error.status === 404 || error.status === 409 || error.status === 410) {
      return {
        kind: "warning",
        tone: "warning",
        retryable: false,
        text: `This request was already decided or has expired, so your decision was not applied. Refresh the queue to see its current state. Nothing was paid.${ref}`,
      };
    }
    return {
      kind: "dependency",
      tone: "danger",
      retryable: true,
      text: `${error.message} (${error.code}).${ref}${action === "decide" ? " Your decision was not recorded and nothing was paid." : ""}`,
    };
  }
  return {
    kind: "dependency",
    tone: "danger",
    retryable: true,
    text:
      action === "load"
        ? "Could not reach the Aegora API, so the approval queue is unknown. This is not an empty queue."
        : "Could not reach the Aegora API. Your decision was not recorded and nothing was paid.",
  };
}
