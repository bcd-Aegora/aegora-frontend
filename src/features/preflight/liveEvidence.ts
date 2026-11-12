import type { ApiPreflightResult } from "@/lib/api/types";
import { REASON_COPY, type ReasonCode } from "@/lib/domain/decision";
import { baseUnitsToDisplay } from "@/lib/money";
import type { DemoEvidence, DemoPolicy } from "./simulator";

function reasonLines(codes: string[]): string[] {
  return codes.map((code) => {
    const copy = REASON_COPY[code as ReasonCode];
    return copy ? `${code}: ${copy}` : code;
  });
}

/** Map a Nest preflight response into the console evidence shape. */
export function evidenceFromPreflight(input: {
  result: ApiPreflightResult;
  agentName: string;
  amountBaseUnits: string;
  provider: string;
  verified: boolean;
  /** Local draft limits for display when the API response does not echo them. */
  policyLimits?: Pick<DemoPolicy, "limitCents" | "thresholdCents">;
}): DemoEvidence {
  const { result } = input;
  const amountDisplay = Number.parseFloat(
    baseUnitsToDisplay(input.amountBaseUnits),
  );
  const amountCents = Math.round(amountDisplay * 100);
  const policy: DemoPolicy = Object.freeze({
    version: result.policyVersion,
    limitCents: input.policyLimits?.limitCents ?? 0,
    thresholdCents: input.policyLimits?.thresholdCents ?? 0,
  });

  return Object.freeze({
    id: result.requestId,
    createdAt: result.evaluatedAt,
    agent: input.agentName,
    policy,
    intent: Object.freeze({
      amountCents: Number.isFinite(amountCents) ? amountCents : 0,
      provider: input.provider,
      verified: input.verified,
    }),
    decision: result.decision,
    reasons: Object.freeze(reasonLines(result.reasonCodes)),
    asset: "USDC",
    network: "Base Sepolia",
    review:
      result.decision === "REVIEW"
        ? "AWAITING_HUMAN"
        : ("NOT_REQUIRED" as const),
    settlement: "NOT_STARTED",
    simulation: false,
    approvalId: result.approvalId,
    policyHash: result.policyHash,
    decisionId: result.decisionId,
  });
}

export function markLiveReview(
  evidence: DemoEvidence,
  approved: boolean,
): DemoEvidence {
  if (evidence.decision !== "REVIEW" || evidence.review !== "AWAITING_HUMAN") {
    throw new Error("Only a pending review can receive one human decision.");
  }
  return Object.freeze({
    ...evidence,
    review: approved ? "DEMO_APPROVED" : "DEMO_REJECTED",
  });
}

/** Map a settle API status onto the console settlement preview. */
export function markLiveSettlement(
  evidence: DemoEvidence,
  status: "SETTLED" | "FAILED" | "UNCERTAIN" | "CREATED" | "SUBMITTED",
): DemoEvidence {
  const settlement =
    status === "SETTLED"
      ? "SETTLED"
      : status === "FAILED"
        ? "FAILED"
        : status === "UNCERTAIN"
          ? "UNCERTAIN"
          : "PENDING";
  return Object.freeze({ ...evidence, settlement });
}
