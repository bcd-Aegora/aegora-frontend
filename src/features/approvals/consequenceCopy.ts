export type ApprovalConsequenceContext = {
  demo: boolean;
  policyVersion: number;
  decision: "APPROVED" | "REJECTED";
};

export function getConsequenceCopy(ctx: ApprovalConsequenceContext): string {
  if (ctx.decision === "REJECTED") return "No funds move. The rejection reason is recorded in the audit trail.";
  if (ctx.demo) return "Demo only: approval is stored in this browser session. No funds move.";
  return `Decision recorded under policy v${ctx.policyVersion}. Settlement is a separate step.`;
}