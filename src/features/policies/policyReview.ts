import { ApiClientError } from "@/lib/api/client";
import type { ApiPolicyRules } from "@/lib/api/types";
import { formatUtc, toNumber } from "@/lib/format";
import { baseUnitsToDisplay, displayToBaseUnits } from "@/lib/money";
import { networkLabel } from "@/lib/networks";
import type { Draft } from "./policyDraft";
import { parseVelocity, velocityDraftValue, velocityLabel } from "./velocity";
import type { PolicyRules } from "./types";

/** One limit a person can edit: what it is called, how it reads, and how its field looks. */
export type LimitField = {
  key: keyof Draft;
  label: string;
  /** One sentence under the input. */
  hint: string;
  /** What the number counts, shown beside the field. */
  unit: (rules: PolicyRules) => string;
  /** The value the rules hold now, in the shape the draft holds it. */
  current: (rules: PolicyRules) => string;
  /** A typed or stored value as the review and the field hint read it. */
  format: (value: string, rules: PolicyRules) => string;
  /** The value the rules hold now, as a table cell reads it. */
  cell: (rules: PolicyRules) => string;
  inputMode: "decimal" | "numeric";
  /** Input padding that keeps the unit clear of the digits. */
  fieldClassName: string;
};

const money = (value: string, rules: PolicyRules) => `${value} ${rules.asset}`;

/** The limits a person can edit: three amounts, then the request rate. */
export const LIMITS: readonly LimitField[] = [
  {
    key: "dailyBudget",
    label: "Daily budget",
    hint: "The most this agent can spend in a day.",
    unit: (rules) => rules.asset,
    current: (rules) => rules.dailyBudget,
    format: money,
    cell: (rules) => rules.dailyBudget,
    inputMode: "decimal",
    fieldClassName: "tabular-nums pr-16",
  },
  {
    key: "perTxMax",
    label: "Per-payment max",
    hint: "The largest single payment.",
    unit: (rules) => rules.asset,
    current: (rules) => rules.perTxMax,
    format: money,
    cell: (rules) => rules.perTxMax,
    inputMode: "decimal",
    fieldClassName: "tabular-nums pr-16",
  },
  {
    key: "approvalThreshold",
    label: "Review above",
    hint: "Payments over this go to a person.",
    unit: (rules) => rules.asset,
    current: (rules) => rules.approvalThreshold,
    format: money,
    cell: (rules) => rules.approvalThreshold,
    inputMode: "decimal",
    fieldClassName: "tabular-nums pr-16",
  },
  {
    key: "velocity",
    label: "Requests per hour",
    hint: "Leave blank for no limit.",
    unit: () => "per hour",
    current: (rules) => velocityDraftValue(rules.velocityLimitPerHour),
    format: (value) => velocityLabel(parseVelocity(value)),
    cell: (rules) => velocityLabel(rules.velocityLimitPerHour),
    inputMode: "numeric",
    fieldClassName: "tabular-nums pr-24",
  },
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
  return LIMITS.some(({ key, current }) => canonical(current(rules)) !== canonical(draft[key]));
}

/** Current and proposed value of each limit, for the review step. Display only. */
export function limitRows(rules: PolicyRules, draft: Draft) {
  return LIMITS.map(({ key, label, current, format }) => ({
    key,
    label,
    before: format(current(rules), rules),
    after: format(draft[key].trim(), rules),
    changed: canonical(current(rules)) !== canonical(draft[key]),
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
      value: velocityLabel(velocity),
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
