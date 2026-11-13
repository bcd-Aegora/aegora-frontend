import type { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import { validateSummary } from "./incidentRules";
import { mapApiIncident } from "./mapApiIncident";
import type { Incident, IncidentScope } from "./types";

export const DEMO_ACTOR = "You (demo session)";

/** `null` means demo mode: no API is configured, so the change lives in this tab only. */
export type IncidentApi = Pick<ApiClient, "openIncident" | "clearIncident">;

export type ActionResult =
  | { ok: true; incident: Incident }
  | { ok: false; failure: ApiFailure; field: boolean };

const isoNow = () => new Date().toISOString();

export async function openIncidentAction(input: {
  api: IncidentApi | null;
  scope: IncidentScope;
  summary: string;
  now?: () => string;
}): Promise<ActionResult> {
  const invalid = validateSummary(input.summary);
  if (invalid) {
    return { ok: false, field: true, failure: { tone: "danger", text: invalid, retryable: false } };
  }
  const summary = input.summary.trim();
  const agentId = input.scope.kind === "agent" ? input.scope.agentId : null;

  if (!input.api) {
    const now = (input.now ?? isoNow)();
    return {
      ok: true,
      incident: {
        id: `demo_inc_${now}`,
        agentId,
        status: "ACTIVE",
        summary,
        openedBy: DEMO_ACTOR,
        openedAt: now,
        clearedBy: null,
        clearedAt: null,
      },
    };
  }

  try {
    const row = await input.api.openIncident(agentId ? { summary, agentId } : { summary });
    return { ok: true, incident: mapApiIncident(row) };
  } catch (error) {
    return { ok: false, field: false, failure: describeApiError(error, { mode: "saving", subject: "incidents" }) };
  }
}

export async function clearIncidentAction(input: {
  api: IncidentApi | null;
  incident: Incident;
  now?: () => string;
}): Promise<ActionResult> {
  if (!input.api) {
    return {
      ok: true,
      incident: { ...input.incident, status: "CLEARED", clearedBy: DEMO_ACTOR, clearedAt: (input.now ?? isoNow)() },
    };
  }
  try {
    const row = await input.api.clearIncident(input.incident.id);
    return { ok: true, incident: mapApiIncident(row) };
  } catch (error) {
    return { ok: false, field: false, failure: describeApiError(error, { mode: "saving", subject: "incidents" }) };
  }
}
