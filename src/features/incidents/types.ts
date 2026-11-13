export type IncidentStatus = "ACTIVE" | "CLEARED";

export type Incident = {
  id: string;
  /** null = workspace-wide stop. */
  agentId: string | null;
  status: IncidentStatus;
  /** The reason given when it was opened. */
  summary: string;
  openedBy: string;
  openedAt: string;
  clearedBy: string | null;
  clearedAt: string | null;
};

export type IncidentScope =
  | { kind: "workspace" }
  | { kind: "agent"; agentId: string; agentName: string };
