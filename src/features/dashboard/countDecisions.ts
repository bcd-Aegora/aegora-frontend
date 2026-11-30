import type { ApiDecisionCounts } from "@/lib/api/types";
import type { Decision } from "@/lib/domain/decision";

export type DecisionCounts = { ALLOW: number; REVIEW: number; BLOCK: number; total: number };

/** Counts decisions on sample rows (demo mode). Null decisions are omitted from A/R/B. */
export function countDecisions(rows: readonly { decision: Decision | null }[]): DecisionCounts {
  const counts: DecisionCounts = { ALLOW: 0, REVIEW: 0, BLOCK: 0, total: rows.length };
  for (const row of rows) {
    if (row.decision === "ALLOW" || row.decision === "REVIEW" || row.decision === "BLOCK") {
      counts[row.decision] += 1;
    }
  }
  return counts;
}

/** Compact strip value: "A 3 · R 1 · B 2". Wraps only between pairs, never inside one. */
export function formatDecisionMix(counts: DecisionCounts): string {
  return `A\u00a0${counts.ALLOW} · R\u00a0${counts.REVIEW} · B\u00a0${counts.BLOCK}`;
}

/** The backend counts every request, so live mode shows its numbers as they are. */
export function fromApiDecisionCounts(counts: ApiDecisionCounts): DecisionCounts {
  return { ALLOW: counts.allow, REVIEW: counts.review, BLOCK: counts.block, total: counts.total };
}

/** The overview figure. `null` means the counts did not load, which must not read as zero. */
export function decisionFigure(counts: DecisionCounts | null): { label: string; value: string } {
  return counts
    ? { label: `Decisions today (${counts.total})`, value: formatDecisionMix(counts) }
    : { label: "Decisions today", value: "—" };
}
