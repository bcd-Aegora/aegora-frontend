import { toNumber } from "@/lib/format";
import { displayToBaseUnits } from "@/lib/money";
import type { Draft } from "./policyDraft";
import type { PolicyRules } from "./types";

/** The three limits a person can edit, in the order every screen shows them. */
export const LIMITS: readonly { key: keyof Draft; label: string }[] = [
  { key: "dailyBudget", label: "Daily budget" },
  { key: "perTxMax", label: "Per-payment max" },
  { key: "approvalThreshold", label: "Review above" },
];

/** Same amount typed two ways ("25", "25.00") compares equal. Unreadable text equals only itself. */
function canonical(amount: string): string {
  try {
    return displayToBaseUnits(amount);
  } catch {
    return amount;
  }
}

/** Whether publishing this draft would change any limit. */
export function hasLimitChange(rules: PolicyRules, draft: Draft): boolean {
  return LIMITS.some(({ key }) => canonical(rules[key]) !== canonical(draft[key]));
}

/** Current and proposed value of each limit, for the review step. Display only. */
export function limitRows(rules: PolicyRules, draft: Draft) {
  return LIMITS.map(({ key, label }) => ({
    key,
    label,
    before: `${rules[key]} ${rules.asset}`,
    after: `${draft[key].trim()} ${rules.asset}`,
    changed: canonical(rules[key]) !== canonical(draft[key]),
  }));
}

/**
 * The payment-limit strip needs a range between the two limits to draw. This only decides what to
 * draw: whether a set of limits is acceptable is the backend's decision.
 */
export function canDrawScale(rules: PolicyRules): boolean {
  return toNumber(rules.approvalThreshold) < toNumber(rules.perTxMax);
}
