export type ApprovalConsequenceContext = {
  demo: boolean;
  policyVersion: number;
  decision: "APPROVED" | "REJECTED";
};

/** Display copy only. Demo decisions live in this browser; live decisions are the backend's record. */
export function getConsequenceCopy(ctx: ApprovalConsequenceContext): string {
  if (ctx.decision === "REJECTED") {
    return ctx.demo
      ? "Demo only: the rejection is stored in this browser session. No agent is notified and no funds move."
      : "No funds move. The rejection reason is recorded in the audit trail.";
  }
  if (ctx.demo) return "Demo only: approval is stored in this browser session. No funds move.";
  return `Decision recorded under policy v${ctx.policyVersion}. Settlement is a separate step.`;
}

/** Sentence under the confirm heading while a decision is being entered. */
export function getConfirmIntro(ctx: ApprovalConsequenceContext): string {
  if (ctx.decision === "REJECTED") {
    return ctx.demo
      ? "Demo only: this records a rejection in your browser. No agent is notified and no payment is sent."
      : "The agent is told the request was rejected and no funds move. Your reason is kept in the audit trail.";
  }
  return ctx.demo
    ? "Demo only: this records an approval in your browser. No payment is sent."
    : `Your approval is recorded under policy v${ctx.policyVersion}. Settlement is a separate step.`;
}
