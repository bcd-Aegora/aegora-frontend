import type { PolicyRules } from "./types";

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
export function describePolicy(rules: PolicyRules): string {
  const { asset } = rules;
  const sentences = [
    `Allows payments up to ${rules.perTxMax} ${asset} each and ${rules.dailyBudget} ${asset} a day on ${rules.network}.`,
    `${rules.providerRule}.`,
    rules.categories === "Any" ? "Any category." : `Categories: ${rules.categories}.`,
    rules.velocityLimit.startsWith("No") ? `${rules.velocityLimit}.` : `Limited to ${rules.velocityLimit}.`,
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
