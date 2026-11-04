import { DECISION_META, type Decision } from "@/lib/domain/decision";
import { StatusBadge } from "./StatusBadge";

/** ALLOW / REVIEW / BLOCK, rendered identically everywhere. */
export function DecisionBadge({ decision }: { decision: Decision }) {
  const meta = DECISION_META[decision];
  return <StatusBadge tone={meta.tone}>{meta.label.toUpperCase()}</StatusBadge>;
}
