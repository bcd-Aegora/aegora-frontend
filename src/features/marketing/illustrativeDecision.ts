/** Educational example only. Never import this into an API client or payment flow. */
export type IllustrativeInput = {
  amount: string;
  limit: string;
  threshold: string;
  verified: boolean;
};

export function illustrativeDecision(input: IllustrativeInput) {
  const fields = [input.amount, input.limit, input.threshold];
  // Decimal minor units avoid floating point comparisons. This demo supports two decimals.
  if (fields.some(value => !/^\d{1,6}(\.\d{1,2})?$/.test(value))) {
    return { decision: null, label: "Check the inputs", reasons: ["Enter amounts from 0 to 999,999.99 with at most two decimal places."] } as const;
  }
  const [amount, limit, threshold] = fields.map(value => Math.round(Number(value) * 100));
  if (amount <= 0 || limit <= 0 || threshold > limit) {
    return { decision: null, label: "Check the inputs", reasons: ["Amount and spending limit must be above zero. The approval threshold cannot exceed the spending limit."] } as const;
  }
  const reasons: string[] = [];
  if (!input.verified) reasons.push("The provider is unverified. This example only permits verified providers.");
  if (amount > limit) reasons.push("The amount exceeds the per-payment spending limit.");
  if (reasons.length) return { decision: "BLOCK", label: "REJECT", reasons } as const;
  if (amount > threshold) return { decision: "REVIEW", label: "REQUIRE_APPROVAL", reasons: ["The amount is within the limit but above the approval threshold. A person must review it before payment could proceed."] } as const;
  return { decision: "ALLOW", label: "AUTO_APPROVE", reasons: ["Verified provider. Amount is within both the spending limit and automatic approval threshold."] } as const;
}
