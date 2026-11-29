export function formatApprovalKeyboardHints(canDecide: boolean): readonly string[] {
  const base = ["J/K: Move", "Esc: Cancel"];
  return canDecide ? [...base, "A: Approve", "R: Reject"] : base;
}
