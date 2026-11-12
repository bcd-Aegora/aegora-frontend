import type { Decision } from "@/lib/domain/decision";

/** Educational model only. Never import this into the API or payment boundary. */
export type DemoPolicy = Readonly<{ version: number; limitCents: number; thresholdCents: number }>;
export type DemoIntent = Readonly<{ amountCents: number; provider: string; verified: boolean }>;
export type SettlementPreview =
  | "NOT_STARTED"
  | "PENDING"
  | "SETTLED"
  | "FAILED"
  | "UNCERTAIN";
export type DemoEvidence = Readonly<{
  id: string;
  createdAt: string;
  agent: string;
  policy: DemoPolicy;
  intent: DemoIntent;
  decision: Decision;
  reasons: readonly string[];
  asset: string;
  network: string;
  review: "NOT_REQUIRED" | "AWAITING_HUMAN" | "DEMO_APPROVED" | "DEMO_REJECTED";
  settlement: SettlementPreview;
  /** false when the snapshot came from POST /v1/preflight */
  simulation: boolean;
  approvalId?: string | null;
  policyHash?: string;
  decisionId?: string;
}>;

export function parseDemoAmount(value: string): number {
  if (!/^\d+(\.\d{1,2})?$/.test(value.trim())) throw new Error("Enter an amount with no more than two decimal places.");
  const cents = Math.round(Number(value) * 100);
  if (!Number.isSafeInteger(cents) || cents <= 0 || cents > 100_000_000) throw new Error("Enter an amount between 0.01 and 1,000,000.");
  return cents;
}

export function createDemoPolicy(version: number, limit: string, threshold: string): DemoPolicy {
  const limitCents = parseDemoAmount(limit);
  const thresholdCents = parseDemoAmount(threshold);
  if (thresholdCents > limitCents) throw new Error("The review threshold must be at or below the transaction limit.");
  if (!Number.isSafeInteger(version) || version < 1) throw new Error("Policy version must be a positive integer.");
  return Object.freeze({ version, limitCents, thresholdCents });
}

export function evaluateIllustrativeIntent(policy: DemoPolicy, intent: DemoIntent): { decision: Decision; reasons: readonly string[] } {
  for (const value of [policy.limitCents, policy.thresholdCents, intent.amountCents]) {
    if (!Number.isSafeInteger(value) || value <= 0 || value > 100_000_000) throw new Error("Invalid demonstration amount.");
  }
  if (policy.thresholdCents > policy.limitCents || !Number.isSafeInteger(policy.version) || policy.version < 1) throw new Error("Invalid demonstration policy.");
  if (!intent.provider.trim() || typeof intent.verified !== "boolean") throw new Error("A provider and its demo verification status are required.");
  const blockers = [];
  if (!intent.verified) blockers.push("PROVIDER_NOT_VERIFIED: this example requires a verified provider.");
  if (intent.amountCents > policy.limitCents) blockers.push("PER_TX_LIMIT_EXCEEDED: amount exceeds the transaction limit.");
  if (blockers.length) return { decision: "BLOCK", reasons: Object.freeze(blockers) };
  if (intent.amountCents > policy.thresholdCents) return { decision: "REVIEW", reasons: Object.freeze(["APPROVAL_REQUIRED: amount exceeds the human-review threshold."]) };
  return { decision: "ALLOW", reasons: Object.freeze(["ALLOW_WITHIN_POLICY: the three illustrative checks passed."]) };
}

export function createDemoEvidence(agent: string, policy: DemoPolicy, intent: DemoIntent, id: string, createdAt: string): DemoEvidence {
  if (!agent.trim()) throw new Error("Create a demo agent first.");
  const result = evaluateIllustrativeIntent(policy, intent);
  return Object.freeze({ id, createdAt, agent, policy: Object.freeze({ ...policy }), intent: Object.freeze({ ...intent }), ...result,
    asset: "Demo USDC", network: "Base Sepolia (illustrative)", review: result.decision === "REVIEW" ? "AWAITING_HUMAN" : "NOT_REQUIRED",
    settlement: "NOT_STARTED", simulation: true });
}

export function reviewDemoEvidence(evidence: DemoEvidence, approve: boolean): DemoEvidence {
  if (evidence.decision !== "REVIEW" || evidence.review !== "AWAITING_HUMAN") throw new Error("Only a pending review can receive one human demo decision.");
  return Object.freeze({ ...evidence, review: approve ? "DEMO_APPROVED" : "DEMO_REJECTED" });
}

/** History is append-only; actions must resume the latest state of that request. */
export function latestDemoEvidence(history: readonly DemoEvidence[], requestId: string): DemoEvidence | undefined {
  return history.findLast(item => item.id === requestId);
}

export function previewDemoSettlement(evidence: DemoEvidence, settlement: SettlementPreview): DemoEvidence {
  if (evidence.decision !== "ALLOW") throw new Error("Review and blocked requests cannot preview settlement.");
  if (!["NOT_STARTED", "PENDING", "SETTLED", "FAILED", "UNCERTAIN"].includes(settlement)) {
    throw new Error("Unknown settlement preview.");
  }
  return Object.freeze({ ...evidence, settlement });
}

export function demoMoney(cents: number) { return (cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
