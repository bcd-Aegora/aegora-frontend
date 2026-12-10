import type { ApiAgent, ApiPolicy, ApiPolicyRules } from "@/lib/api/types";
import { baseUnitsToDisplay, displayToBaseUnits } from "@/lib/money";
import { networkId, networkLabel } from "@/lib/networks";
import { parseVelocity } from "./velocity";
import type { AgentPolicy, PolicyRules, PolicyVersion } from "./types";

/** Sensible first-policy defaults for Base Sepolia USDC demos (display amounts). */
export const DEFAULT_DISPLAY_LIMITS = {
  dailyBudget: "25.00",
  perTxMax: "20.00",
  approvalThreshold: "2.00",
  velocity: 10,
} as const;

export function defaultApiRules(): ApiPolicyRules {
  return {
    dailyBudgetBaseUnits: displayToBaseUnits(DEFAULT_DISPLAY_LIMITS.dailyBudget),
    monthlyBudgetBaseUnits: null,
    perTransactionMaxBaseUnits: displayToBaseUnits(DEFAULT_DISPLAY_LIMITS.perTxMax),
    approvalThresholdBaseUnits: displayToBaseUnits(
      DEFAULT_DISPLAY_LIMITS.approvalThreshold,
    ),
    allowedAssets: ["USDC"],
    allowedNetworks: ["eip155:84532"],
    providerAllowlist: [],
    providerDenylist: [],
    allowedCategories: ["Data", "Search", "Reports"],
    velocityLimitPerHour: DEFAULT_DISPLAY_LIMITS.velocity,
    activeFrom: null,
    expiresAt: null,
  };
}

export function apiRulesToDisplay(rules: ApiPolicyRules): PolicyRules {
  const asset = rules.allowedAssets[0] ?? "USDC";
  const network = networkLabel(rules.allowedNetworks[0] ?? "eip155:84532");
  const providers =
    rules.providerDenylist.length > 0
      ? `Deny: ${rules.providerDenylist.join(", ")}`
      : rules.providerAllowlist.length > 0
        ? `Allow: ${rules.providerAllowlist.join(", ")}`
        : "Any provider (no allow/deny list)";
  return {
    dailyBudget: baseUnitsToDisplay(rules.dailyBudgetBaseUnits),
    perTxMax: baseUnitsToDisplay(rules.perTransactionMaxBaseUnits),
    approvalThreshold: baseUnitsToDisplay(rules.approvalThresholdBaseUnits),
    asset,
    network,
    providerRule: providers,
    categories:
      rules.allowedCategories.length > 0
        ? rules.allowedCategories.join(", ")
        : "Any",
    velocityLimitPerHour: rules.velocityLimitPerHour ?? null,
    expiresAt: rules.expiresAt ?? "",
  };
}

export function mergeDisplayIntoApiRules(
  previous: ApiPolicyRules,
  draft: {
    dailyBudget: string;
    perTxMax: string;
    approvalThreshold: string;
    velocity: string;
  },
): ApiPolicyRules {
  return {
    ...previous,
    dailyBudgetBaseUnits: displayToBaseUnits(draft.dailyBudget.trim()),
    perTransactionMaxBaseUnits: displayToBaseUnits(draft.perTxMax.trim()),
    approvalThresholdBaseUnits: displayToBaseUnits(
      draft.approvalThreshold.trim(),
    ),
    velocityLimitPerHour: parseVelocity(draft.velocity),
    allowedNetworks: previous.allowedNetworks.map(networkId),
  };
}

export function mapApiVersion(row: ApiPolicy): PolicyVersion {
  return {
    version: row.version,
    status: row.status === "ACTIVE" ? "ACTIVE" : "SUPERSEDED",
    publishedAt: row.createdAt,
    publishedBy: row.createdBySubject,
    hash: row.policyHash,
    anchored: false,
    note:
      row.status === "ACTIVE"
        ? "Active policy version from the API."
        : "Superseded — kept for audit.",
    rules: apiRulesToDisplay(row.rules),
  };
}

/** Group API policy rows for one agent (newest version first). */
export function mapAgentPolicies(
  agent: ApiAgent,
  rows: ApiPolicy[],
): AgentPolicy | null {
  if (rows.length === 0) return null;
  const sorted = [...rows].sort((a, b) => b.version - a.version);
  return {
    agentId: agent.id,
    agentName: agent.name,
    agentStatus: agent.status,
    versions: sorted.map(mapApiVersion),
  };
}

/** Placeholder card so an agent without a policy can publish v1. */
export function emptyAgentPolicy(agent: ApiAgent): AgentPolicy {
  const rules = apiRulesToDisplay(defaultApiRules());
  return {
    agentId: agent.id,
    agentName: agent.name,
    agentStatus: agent.status,
    versions: [
      {
        version: 0,
        status: "ACTIVE",
        publishedAt: new Date(0).toISOString(),
        publishedBy: "—",
        hash: "none",
        anchored: false,
        note: "No policy yet — publish version 1 to set limits.",
        rules,
      },
    ],
  };
}

/** Recover API rules shape from the active display version (best-effort). */
export function displayRulesToApiRules(rules: PolicyRules): ApiPolicyRules {
  const base = defaultApiRules();
  return {
    ...base,
    dailyBudgetBaseUnits: displayToBaseUnits(rules.dailyBudget),
    perTransactionMaxBaseUnits: displayToBaseUnits(rules.perTxMax),
    approvalThresholdBaseUnits: displayToBaseUnits(rules.approvalThreshold),
    allowedAssets: [rules.asset || "USDC"],
    allowedNetworks: [networkId(rules.network || "eip155:84532")],
    velocityLimitPerHour: rules.velocityLimitPerHour,
    allowedCategories:
      rules.categories && rules.categories !== "Any"
        ? rules.categories.split(",").map((part) => part.trim()).filter(Boolean)
        : base.allowedCategories,
    expiresAt: rules.expiresAt || null,
  };
}
