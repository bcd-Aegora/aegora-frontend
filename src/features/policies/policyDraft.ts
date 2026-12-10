import { formatUtc, toNumber } from "@/lib/format";
import type { AgentPolicy, PolicyRules, PolicyVersion } from "./types";
import { parseVelocity, velocityLabel } from "./velocity";

export type Draft = { dailyBudget: string; perTxMax: string; approvalThreshold: string; velocity: string };
export type DraftErrors = Partial<Record<keyof Draft, string>>;

export function ruleFacts(rules: PolicyRules) {
  return [
    { key: "dailyBudget", label: "Daily budget", value: `${rules.dailyBudget} ${rules.asset}` },
    { key: "perTxMax", label: "Per-payment max", value: `${rules.perTxMax} ${rules.asset}` },
    { key: "approvalThreshold", label: "Review above", value: `${rules.approvalThreshold} ${rules.asset}` },
    { key: "asset", label: "Asset · network", value: `${rules.asset} · ${rules.network}` },
    { key: "providerRule", label: "Providers", value: rules.providerRule },
    { key: "categories", label: "Categories", value: rules.categories },
    { key: "velocityLimitPerHour", label: "Velocity", value: velocityLabel(rules.velocityLimitPerHour) },
    { key: "expiresAt", label: "Expires", value: rules.expiresAt ? formatUtc(rules.expiresAt) : "No expiry" },
  ];
}

/** Format check only. Whether the numbers make a coherent policy is the backend's decision. */
export function validate(draft: Draft): DraftErrors {
  const errors: DraftErrors = {};
  (["dailyBudget", "perTxMax", "approvalThreshold"] as const).forEach((key) => {
    if (!/^\d+(\.\d{1,6})?$/.test(draft[key].trim()) || toNumber(draft[key]) <= 0) {
      errors[key] = "Enter an amount above 0, e.g. 5.00.";
    }
  });
  if (draft.velocity.trim() !== "" && parseVelocity(draft.velocity) === null) {
    errors.velocity = "Enter a whole number of requests, or leave it blank for no limit.";
  }
  return errors;
}

/** Rules for a newly published version: the latest rules with the three edited limits applied. */
export function applyDraft(rules: PolicyRules, draft: Draft): PolicyRules {
  return {
    ...rules,
    dailyBudget: draft.dailyBudget.trim(),
    perTxMax: draft.perTxMax.trim(),
    approvalThreshold: draft.approvalThreshold.trim(),
    velocityLimitPerHour: parseVelocity(draft.velocity),
  };
}

/** Puts a new version first and marks every earlier real version superseded (placeholder v0 is dropped). */
export function withPublishedVersion(
  policies: AgentPolicy[],
  agentId: string,
  next: PolicyVersion,
): AgentPolicy[] {
  return policies.map((item) =>
    item.agentId === agentId
      ? {
          ...item,
          versions: [
            next,
            ...item.versions
              .filter((v) => v.version > 0)
              .map((v) => ({ ...v, status: "SUPERSEDED" as const })),
          ],
        }
      : item,
  );
}
