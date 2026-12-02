export type FirstRunState = "done" | "todo" | "unknown";
export type FirstRunStep = { id: "agent" | "policy" | "request"; label: string; href: string; state: FirstRunState };

export function firstRunSteps(input: {
  agentCount: number;
  /** Among the policies that loaded. */
  agentsWithActivePolicy: number;
  /** Policy loads that failed: they could still hide an active policy. */
  policyLoadFailures: number;
  requestCount: number;
}): FirstRunStep[] {
  const { agentCount, agentsWithActivePolicy, policyLoadFailures, requestCount } = input;
  // One loaded active policy proves the step is done; "unknown" only when none was seen and a load failed.
  const policyState: FirstRunState =
    agentCount === 0 ? "todo" : agentsWithActivePolicy > 0 ? "done" : policyLoadFailures > 0 ? "unknown" : "todo";
  return [
    { id: "agent", label: "Create an agent", href: "/agents", state: agentCount > 0 ? "done" : "todo" },
    { id: "policy", label: "Set a spending rule for it", href: "/policies", state: policyState },
    {
      id: "request",
      label: "Send a test payment request from your agent and see it in Payments",
      href: "/developers",
      state: requestCount > 0 ? "done" : "todo",
    },
  ];
}

export const firstRunComplete = (steps: readonly FirstRunStep[]): boolean => steps.every((s) => s.state === "done");

/** Counts for the progress bar and the single "next up" step. `unknown` counts as not done. */
export function firstRunProgress(steps: readonly FirstRunStep[]): {
  done: number;
  total: number;
  nextId: FirstRunStep["id"] | null;
} {
  const done = steps.filter((s) => s.state === "done").length;
  const next = steps.find((s) => s.state !== "done");
  return { done, total: steps.length, nextId: next?.id ?? null };
}
