import type { ApiPolicyRules } from "@/lib/api/types";
import { displayToBaseUnits } from "@/lib/money";

/**
 * Stable provider id for the live preflight call, derived from the name the person typed.
 * When `verified` is false, appends `_unverified` so the backend trust stub can fail closed
 * (until a real provider registry lands).
 */
export function providerSlug(name: string, verified = true): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, verified ? 48 : 36);
  const base = `prov_${slug || "demo"}`;
  return verified ? base : `${base}_unverified`;
}

/**
 * Policy payload for the live API. The person chooses every amount; the browser derives nothing,
 * and the API validates the rules again.
 */
export function buildLivePolicyRules(
  limit: string,
  threshold: string,
  dailyBudget: string,
): ApiPolicyRules {
  return {
    dailyBudgetBaseUnits: displayToBaseUnits(dailyBudget.trim()),
    monthlyBudgetBaseUnits: null,
    perTransactionMaxBaseUnits: displayToBaseUnits(limit.trim()),
    approvalThresholdBaseUnits: displayToBaseUnits(threshold.trim()),
    allowedAssets: ["USDC"],
    allowedNetworks: ["eip155:84532"],
    providerAllowlist: [],
    providerDenylist: [],
    allowedCategories: ["Data", "Search", "Reports"],
    velocityLimitPerHour: 20,
    activeFrom: null,
    expiresAt: null,
  };
}
