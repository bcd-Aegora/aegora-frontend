import { formatPolicyDate } from "./describePolicy";
import type { PolicyRules, PolicyVersion } from "./types";

export type RuleChange = { key: keyof PolicyRules; label: string; before: string; after: string };

const FIELDS: { key: keyof PolicyRules; label: string }[] = [
  { key: "dailyBudget", label: "Daily budget" },
  { key: "perTxMax", label: "Per-payment max" },
  { key: "approvalThreshold", label: "Review above" },
  { key: "asset", label: "Asset" },
  { key: "network", label: "Network" },
  { key: "providerRule", label: "Providers" },
  { key: "categories", label: "Categories" },
  { key: "velocityLimit", label: "Velocity limit" },
  { key: "expiresAt", label: "Expires" },
];

const MONEY = new Set<keyof PolicyRules>(["dailyBudget", "perTxMax", "approvalThreshold"]);

function show(rules: PolicyRules, key: keyof PolicyRules): string {
  if (MONEY.has(key)) return `${rules[key]} ${rules.asset}`;
  if (key === "expiresAt") return formatPolicyDate(rules.expiresAt) ?? (rules.expiresAt || "No expiry");
  return rules[key];
}

/** Which rule fields differ between two versions. Metadata (note, publisher, hash) is not compared. Display only. */
export function diffPolicyVersions(older: PolicyVersion, newer: PolicyVersion): RuleChange[] {
  const changes: RuleChange[] = [];
  for (const { key, label } of FIELDS) {
    const before = show(older.rules, key);
    const after = show(newer.rules, key);
    if (before !== after) changes.push({ key, label, before, after });
  }
  return changes;
}
