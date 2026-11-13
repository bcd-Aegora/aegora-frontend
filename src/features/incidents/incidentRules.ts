import type { Incident, IncidentScope } from "./types";

export const SUMMARY_MIN = 3;
export const SUMMARY_MAX = 280;

/** Ends a reason with a full stop unless it already ends the sentence, so it can be followed by more text. */
export function asSentence(text: string): string {
  const trimmed = text.trim();
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

export function validateSummary(text: string): string | null {
  const trimmed = text.trim();
  if (trimmed.length < SUMMARY_MIN) {
    return "Give a short reason (at least 3 characters). It is kept in the audit trail.";
  }
  if (trimmed.length > SUMMARY_MAX) {
    return `Keep the reason to ${SUMMARY_MAX} characters or fewer.`;
  }
  return null;
}

export function activeWorkspaceIncident(list: readonly Incident[]): Incident | null {
  return list.find((incident) => incident.status === "ACTIVE" && incident.agentId === null) ?? null;
}

export function activeAgentIncident(list: readonly Incident[], agentId: string): Incident | null {
  return list.find((incident) => incident.status === "ACTIVE" && incident.agentId === agentId) ?? null;
}

export function upsertIncidentIn(list: readonly Incident[], incident: Incident): Incident[] {
  return list.some((item) => item.id === incident.id)
    ? list.map((item) => (item.id === incident.id ? incident : item))
    : [incident, ...list];
}

/** Effects of opening, in plain words. Describes what the backend does; computes nothing. */
export function openConsequences(scope: IncidentScope): string[] {
  const subject =
    scope.kind === "workspace"
      ? "Every new payment request in this workspace will be BLOCKED until someone clears this."
      : `Every new payment request from ${scope.agentName} will be BLOCKED until someone clears this.`;
  return [
    subject,
    ...(scope.kind === "agent" ? ["Other agents keep working under their own spending rules."] : []),
    "Payments already settled are not reversed.",
    "Your reason, your name and the time are recorded.",
  ];
}

export function clearConsequences(scope: IncidentScope): string[] {
  return [
    scope.kind === "workspace"
      ? "Payment requests will be checked against spending rules again."
      : `Payment requests from ${scope.agentName} will be checked against its spending rules again.`,
    "Who cleared it and when is recorded.",
  ];
}

export function dialogCopy(
  mode: "open" | "clear",
  scope: IncidentScope,
): { title: string; confirm: string; cancel: string } {
  if (scope.kind === "workspace") {
    return mode === "open"
      ? { title: "Stop all payments?", confirm: "Stop all payments", cancel: "Keep running" }
      : { title: "Resume payments?", confirm: "Resume payments", cancel: "Keep stopped" };
  }
  return mode === "open"
    ? { title: `Freeze ${scope.agentName}?`, confirm: `Freeze ${scope.agentName}`, cancel: "Keep running" }
    : { title: `Unfreeze ${scope.agentName}?`, confirm: `Unfreeze ${scope.agentName}`, cancel: "Keep frozen" };
}
