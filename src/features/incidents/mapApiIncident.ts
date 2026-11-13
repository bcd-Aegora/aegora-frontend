import type { ApiIncident } from "@/lib/api/types";
import type { Incident } from "./types";

export function mapApiIncident(row: ApiIncident): Incident {
  return {
    id: row.id,
    agentId: row.agentId ?? null,
    status: row.status,
    summary: row.summary,
    openedBy: row.openedBySubject,
    openedAt: row.openedAt,
    clearedBy: row.clearedBySubject ?? null,
    clearedAt: row.clearedAt ?? null,
  };
}
