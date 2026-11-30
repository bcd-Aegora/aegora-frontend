/** Approvals waiting for a person, loaded once for the whole agent list. */
export type PendingState =
  | { kind: "loading" }
  | { kind: "ready"; byAgent: ReadonlyMap<string, number> }
  | { kind: "failed" };

/** The backend decides what is pending (and expires it); this only counts what it says. */
export function countPending(
  rows: readonly { agentId?: string; status: string }[],
): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const row of rows) {
    if (row.status !== "PENDING" || !row.agentId) continue;
    counts.set(row.agentId, (counts.get(row.agentId) ?? 0) + 1);
  }
  return counts;
}

export function pendingFor(state: PendingState | undefined, agentId: string): number {
  return state?.kind === "ready" ? (state.byAgent.get(agentId) ?? 0) : 0;
}

export function waitingLabel(count: number): string {
  return `${count} ${count === 1 ? "payment" : "payments"} waiting`;
}
