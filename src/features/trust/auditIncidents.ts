import type { Incident } from "@/features/incidents/types";

export type AuditIncidentRow = {
  id: string;
  scope: string;
  summary: string;
  openedBy: string;
  openedAt: string;
};

/** Active incidents for the Audit page. The API lists only active ones, so cleared history is not available here. */
export function activeIncidentRows(
  incidents: readonly Incident[],
  agentNames: ReadonlyMap<string, string>,
): AuditIncidentRow[] {
  return incidents
    .filter((i) => i.status === "ACTIVE")
    .map((i) => ({
      id: i.id,
      scope: i.agentId === null ? "All payments" : (agentNames.get(i.agentId) ?? i.agentId),
      summary: i.summary,
      openedBy: i.openedBy,
      openedAt: i.openedAt,
    }))
    .sort((a, b) => b.openedAt.localeCompare(a.openedAt));
}
