import { ApiClientError } from "@/lib/api/client";
import type { ApiPolicyRules } from "@/lib/api/types";
import { formatUtc, toNumber } from "@/lib/format";
import { baseUnitsToDisplay, displayToBaseUnits } from "@/lib/money";
import { networkLabel } from "@/lib/networks";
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

/**
 * Every rule a new version takes over from the one it is built on, read from the object that will be
 * sent, so the review cannot leave one out. The three edited limits are shown separately.
 */
export function carriedFacts(rules: ApiPolicyRules) {
  const asset = rules.allowedAssets[0] ?? "USDC";
  const list = (values: readonly string[], empty: string) => (values.length > 0 ? values.join(", ") : empty);
  const date = (iso: string | null | undefined, empty: string) => (iso ? formatUtc(iso) : empty);
  const monthly = rules.monthlyBudgetBaseUnits;
  const velocity = rules.velocityLimitPerHour;
  return [
    { key: "allowedAssets", label: "Assets", value: list(rules.allowedAssets, "None listed") },
    { key: "allowedNetworks", label: "Networks", value: list(rules.allowedNetworks.map(networkLabel), "None listed") },
    {
      key: "monthlyBudgetBaseUnits",
      label: "Monthly budget",
      value: monthly ? `${baseUnitsToDisplay(monthly)} ${asset}` : "None",
    },
    { key: "providerAllowlist", label: "Allowed providers", value: list(rules.providerAllowlist, "No allow list") },
    { key: "providerDenylist", label: "Denied providers", value: list(rules.providerDenylist, "No deny list") },
    { key: "allowedCategories", label: "Categories", value: list(rules.allowedCategories, "Any") },
    {
      key: "velocityLimitPerHour",
      label: "Velocity",
      value: velocity != null ? `${velocity} requests per hour` : "No velocity limit",
    },
    { key: "activeFrom", label: "Starts", value: date(rules.activeFrom, "No start date") },
    { key: "expiresAt", label: "Expires", value: date(rules.expiresAt, "No expiry") },
  ];
}

/**
 * True only when the API refused a publish, so the old version is certainly still in force. A
 * timeout, a lost connection or a server error leaves it unknown: the version may have been saved.
 */
export function publishWasRejected(error: unknown): boolean {
  return error instanceof ApiClientError && error.status >= 400 && error.status < 500 && error.status !== 408;
}
