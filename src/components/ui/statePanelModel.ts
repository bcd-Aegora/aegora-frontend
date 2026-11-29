export type StateKind =
  | "loading"
  | "empty"
  | "success"
  | "warning"
  | "validation"
  | "permission"
  | "dependency"
  | "unknown_settlement";

export type StateTone = "info" | "warning" | "danger" | "success" | "neutral";

export function toStateTone(kind: StateKind): StateTone {
  if (kind === "success") return "success";
  if (kind === "warning") return "warning";
  if (kind === "validation" || kind === "permission" || kind === "dependency") return "danger";
  if (kind === "unknown_settlement") return "warning";
  if (kind === "empty") return "neutral";
  return "info";
}