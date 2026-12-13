/**
 * Scopes a machine key can carry. Mirrors API_KEY_GRANTABLE_PERMISSIONS in the
 * backend, which is the authority: the server refuses anything outside this
 * list, and refuses a scope the creator does not hold.
 */
export const API_KEY_SCOPES = [
  {
    value: "preflight:run",
    label: "Run preflight",
    hint: "Evaluate a payment intent before it is paid.",
  },
  {
    value: "payments:execute",
    label: "Settle payments",
    hint: "Settle ALLOW decisions and approved REVIEW requests.",
  },
  {
    value: "payments:read",
    label: "Read payments",
    hint: "Read transactions, receipts, and the audit timeline.",
  },
  {
    value: "agents:read",
    label: "Read agents",
    hint: "List and view agents.",
  },
  {
    value: "policies:read",
    label: "Read policies",
    hint: "List and view policies.",
  },
  {
    value: "approvals:read",
    label: "Read approvals",
    hint: "View approvals. Deciding them stays human-only.",
  },
] as const;

export type ApiKeyScope = (typeof API_KEY_SCOPES)[number]["value"];

/** What the SDK calls, pre-selected so new keys start least-privileged. */
export const DEFAULT_API_KEY_SCOPES: readonly ApiKeyScope[] = [
  "preflight:run",
  "payments:execute",
  "payments:read",
  // Preflight looks up the agent, so without this the SDK is refused.
  "agents:read",
];
