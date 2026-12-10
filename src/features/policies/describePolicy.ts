import type { AgentPolicy, PolicyRules } from "./types";
import { velocityLabel } from "./velocity";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "31 Dec 2026" in UTC, or null when the value is empty or not a date. */
export function formatPolicyDate(iso: string): string | null {
  if (!iso) return null;
  const time = Date.parse(iso);
  // Newer ICU writes "Sept"; keep the three-letter month so the copy is the same everywhere.
  return Number.isNaN(time) ? null : dateFormat.format(new Date(time)).replace("Sept", "Sep");
}

/**
 * One paragraph saying what a policy's rules say. Display only: it never claims what the
 * backend will do beyond the stated rules.
 */
export function describePolicy(rules: PolicyRules, agentStatus: AgentPolicy["agentStatus"] = "ACTIVE"): string {
  const { asset } = rules;
  const limits = `up to ${rules.perTxMax} ${asset} each and ${rules.dailyBudget} ${asset} a day on ${rules.network}`;
  // A paused or revoked agent is refused whatever its rules say, so the opening must not promise payments.
  const opening =
    agentStatus === "REVOKED"
      ? `Revoked: this agent can no longer pay. Its last rules allowed payments ${limits}.`
      : agentStatus === "PAUSED"
        ? `Paused: new payments are refused until the agent is resumed. When active, its rules allow payments ${limits}.`
        : `Allows payments ${limits}.`;
  const sentences = [
    opening,
    `${rules.providerRule}.`,
    rules.categories === "Any" ? "Any category." : `Categories: ${rules.categories}.`,
    rules.velocityLimitPerHour === null ? "No velocity limit." : `Limited to ${velocityLabel(rules.velocityLimitPerHour)}.`,
    `Payments above ${rules.approvalThreshold} ${asset} are held for a person to review.`,
  ];
  if (!rules.expiresAt) {
    sentences.push("No expiry date.");
  } else {
    const day = formatPolicyDate(rules.expiresAt);
    if (day) sentences.push(`These rules stop applying on ${day}.`);
  }
  return sentences.join(" ");
}
