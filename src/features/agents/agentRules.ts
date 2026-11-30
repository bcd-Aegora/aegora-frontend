import type { AgentPolicy, PolicyRules, PolicyVersion } from "@/features/policies/types";
import type { ApiFailure } from "@/lib/api/describeApiError";
import type { Agent } from "./types";

/** What the page knows about one agent's spending rules. Display only: the backend enforces them. */
export type RulesState =
  | { kind: "loading" }
  | { kind: "none" }
  | { kind: "set"; version: number; rules: PolicyRules }
  | { kind: "failed"; failure: ApiFailure };

/** An agent with no entry is unknown (not loaded, or the role cannot read policies). */
export type RulesById = Readonly<Record<string, RulesState>>;

/** The version in force. Version 0 is the placeholder for "never published". */
export function activeRules(policy: AgentPolicy | null): PolicyVersion | null {
  return policy?.versions.find((v) => v.status === "ACTIVE" && v.version > 0) ?? null;
}

export function rulesStateFrom(policy: AgentPolicy | null): RulesState {
  const current = activeRules(policy);
  return current ? { kind: "set", version: current.version, rules: current.rules } : { kind: "none" };
}

/** Only a confirmed "none" counts: an unknown answer must never read as missing rules. */
export function needsRules(agent: Pick<Agent, "id" | "status">, rules: RulesById): boolean {
  return agent.status !== "REVOKED" && rules[agent.id]?.kind === "none";
}

export type SetupStepState = "done" | "current" | "upcoming";
export type SetupStep = { id: "agent" | "rules" | "request"; label: string; state: SetupStepState };

/** The path every agent follows: created, given rules, then asking to pay. */
export function setupSteps({ hasRules, requestCount }: { hasRules: boolean; requestCount: number }): SetupStep[] {
  const requested = requestCount > 0;
  return [
    { id: "agent", label: "Create the agent", state: "done" },
    { id: "rules", label: "Set spending rules", state: hasRules ? "done" : "current" },
    {
      id: "request",
      label: "First payment request",
      state: requested ? "done" : hasRules ? "current" : "upcoming",
    },
  ];
}
