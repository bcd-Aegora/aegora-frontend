import { DECISION_META, type Decision } from "@/lib/domain/decision";
import { StatusBadge } from "./StatusBadge";

/** ALLOW / REVIEW / BLOCK, rendered identically everywhere. A missing decision is "not recorded", never a default. */
export function DecisionBadge({ decision }: { decision: Decision | null }) {
  if (decision === null) return <StatusBadge tone="neutral">NOT RECORDED</StatusBadge>;
  const meta = DECISION_META[decision];
  return <StatusBadge tone={meta.tone}>{meta.label.toUpperCase()}</StatusBadge>;
}
