import { formatPolicyDate } from "./describePolicy";
import type { PolicyRules, PolicyVersion } from "./types";
import { velocityLabel } from "./velocity";

export type RuleChange = { key: keyof PolicyRules; label: string; before: string; after: string };

const FIELDS: { key: keyof PolicyRules; label: string }[] = [
  { key: "dailyBudget", label: "Daily budget" },
  { key: "perTxMax", label: "Per-payment max" },
  { key: "approvalThreshold", label: "Review above" },
  { key: "asset", label: "Asset" },
  { key: "network", label: "Network" },
  { key: "providerRule", label: "Providers" },
  { key: "categories", label: "Categories" },
  { key: "velocityLimitPerHour", label: "Velocity limit" },
  { key: "expiresAt", label: "Expires" },
];

const MONEY = new Set<keyof PolicyRules>(["dailyBudget", "perTxMax", "approvalThreshold"]);

function show(rules: PolicyRules, key: keyof PolicyRules): string {
  if (MONEY.has(key)) return `${rules[key]} ${rules.asset}`;
  if (key === "expiresAt") return formatPolicyDate(rules.expiresAt) ?? (rules.expiresAt || "No expiry");
  if (key === "velocityLimitPerHour") return velocityLabel(rules.velocityLimitPerHour);
  return rules[key];
}

function timeOf(iso: string): string {
  const time = Date.parse(iso);
  return Number.isNaN(time) ? iso : `${new Date(time).toISOString().slice(11, 16)} UTC`;
}

/** Which rule fields differ between two versions. Metadata (note, publisher, hash) is not compared. Display only. */
export function diffPolicyVersions(older: PolicyVersion, newer: PolicyVersion): RuleChange[] {
  const changes: RuleChange[] = [];
  for (const { key, label } of FIELDS) {
    let before = show(older.rules, key);
    let after = show(newer.rules, key);
    if (key === "expiresAt" && before === after && older.rules.expiresAt !== newer.rules.expiresAt) {
      // Same day, different time: show the time so the change is not reported as "note only".
      before = `${before} ${timeOf(older.rules.expiresAt)}`;
      after = `${after} ${timeOf(newer.rules.expiresAt)}`;
    }
    if (before !== after) changes.push({ key, label, before, after });
  }
  return changes;
}
