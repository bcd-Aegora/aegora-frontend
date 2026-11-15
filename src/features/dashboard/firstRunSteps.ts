export type FirstRunState = "done" | "todo" | "unknown";
export type FirstRunStep = { id: "agent" | "policy" | "request"; label: string; href: string; state: FirstRunState };

export function firstRunSteps(input: {
  agentCount: number;
  agentsWithActivePolicy: number | null;
  requestCount: number;
}): FirstRunStep[] {
  const { agentCount, agentsWithActivePolicy, requestCount } = input;
  const policyState: FirstRunState =
    agentCount === 0 ? "todo" : agentsWithActivePolicy === null ? "unknown" : agentsWithActivePolicy > 0 ? "done" : "todo";
  return [
    { id: "agent", label: "Create an agent", href: "/agents", state: agentCount > 0 ? "done" : "todo" },
    { id: "policy", label: "Set a spending rule for it", href: "/policies", state: policyState },
    {
      id: "request",
      label: "Send a test payment request from your agent and see it in Payments",
      href: "/transactions",
      state: requestCount > 0 ? "done" : "todo",
    },
  ];
}

export const firstRunComplete = (steps: readonly FirstRunStep[]): boolean => steps.every((s) => s.state === "done");
