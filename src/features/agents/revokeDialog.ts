import type { Agent } from "./types";

export type RevokeContext = {
  /** The agent's active policy version, when the page knows it. */
  policyVersion?: number;
};

/** What revoking costs, in plain language. Order matters: money first, then the way back. */
export function revokeConsequences(
  agent: Pick<Agent, "walletLabel" | "network">,
  context: RevokeContext = {},
): string[] {
  const lines = [
    `It will never be able to propose payments again, including from ${agent.walletLabel.toLowerCase()} on ${agent.network}.`,
  ];
  if (context.policyVersion !== undefined) {
    lines.push(`Its policy v${context.policyVersion} will be retired and cannot be changed.`);
  }
  lines.push(
    "To use it again you would register a new agent.",
    "If you only need a break, pause it instead. Pausing is reversible.",
  );
  return lines;
}
