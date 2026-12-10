/** Approvals waiting for a person, loaded once for the whole agent list. */
export type PendingState =
  | { kind: "loading" }
  | {
      kind: "ready";
      byAgent: ReadonlyMap<string, number>;
      /** Money waiting, keyed by agent and asset, because a policy caps one asset at a time. */
      amountByAgent: ReadonlyMap<string, number>;
    }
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

/** Both facts every agent surface needs from one approval list: how many wait, and how much money. */
export function readyPending(
  rows: readonly { agentId?: string; status: string; amount?: string; asset?: string }[],
): PendingState {
  const amounts = new Map<string, number>();
  for (const row of rows) {
    if (row.status !== "PENDING" || !row.agentId) continue;
    const key = pendingKey(row.agentId, row.asset ?? "");
    amounts.set(key, (amounts.get(key) ?? 0) + (Number(row.amount) || 0));
  }
  return { kind: "ready", byAgent: countPending(rows), amountByAgent: amounts };
}

/** Money waiting for a decision on this agent, in one asset. Null when the list is not loaded. */
export function awaitingFor(state: PendingState | undefined, agentId: string, asset: string): number | null {
  if (state?.kind !== "ready") return null;
  return state.amountByAgent.get(pendingKey(agentId, asset)) ?? 0;
}

function pendingKey(agentId: string, asset: string): string {
  return `${agentId}|${asset}`;
}

export function pendingFor(state: PendingState | undefined, agentId: string): number {
  return state?.kind === "ready" ? (state.byAgent.get(agentId) ?? 0) : 0;
}

export function waitingLabel(count: number): string {
  return `${count} ${count === 1 ? "payment" : "payments"} waiting`;
}
