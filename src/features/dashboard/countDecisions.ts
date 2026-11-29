import type { Decision } from "@/lib/domain/decision";

export type DecisionCounts = { ALLOW: number; REVIEW: number; BLOCK: number; total: number };

/** Count policy decisions on ledger rows for Overview. Null decisions are omitted from A/R/B. */
export function countDecisions(rows: readonly { decision: Decision | null }[]): DecisionCounts {
  const counts: DecisionCounts = { ALLOW: 0, REVIEW: 0, BLOCK: 0, total: rows.length };
  for (const row of rows) {
    if (row.decision === "ALLOW" || row.decision === "REVIEW" || row.decision === "BLOCK") {
      counts[row.decision] += 1;
    }
  }
  return counts;
}

/** Compact strip value: "A 3 · R 1 · B 2". */
export function formatDecisionMix(counts: DecisionCounts): string {
  return `A ${counts.ALLOW} · R ${counts.REVIEW} · B ${counts.BLOCK}`;
}
