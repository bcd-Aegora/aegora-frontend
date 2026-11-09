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
  if (fields.some((value) => !/^\d{1,6}(\.\d{1,2})?$/.test(value))) {
    return {
      decision: null,
      label: "Check inputs",
      headline: "Invalid",
      reasons: ["Use plain numbers, up to two decimals."],
    } as const;
  }
  const [amount, limit, threshold] = fields.map((value) => Math.round(Number(value) * 100));
  if (amount <= 0 || limit <= 0 || threshold > limit) {
    return {
      decision: null,
      label: "Check inputs",
      headline: "Invalid",
      reasons: ["Amount and max must be above zero."],
    } as const;
  }
  const reasons: string[] = [];
  if (!input.verified) reasons.push("Seller isn’t trusted.");
  if (amount > limit) reasons.push("Asked more than the max.");
  if (reasons.length) {
    return { decision: "BLOCK", label: "BLOCK", headline: "Blocked", reasons } as const;
  }
  if (amount > threshold) {
    return {
      decision: "REVIEW",
      label: "REVIEW",
      headline: "Review",
      reasons: ["Over the auto-approve amount."],
    } as const;
  }
  return {
    decision: "ALLOW",
    label: "ALLOW",
    headline: "Allowed",
    reasons: ["Under the max. Seller trusted."],
  } as const;
}
