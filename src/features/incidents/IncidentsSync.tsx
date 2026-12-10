"use client";

import { useEffect } from "react";
import { useDataRevision } from "@/lib/state/dataRevision";
import { ApiClient } from "@/lib/api/client";
import { describeApiError } from "@/lib/api/describeApiError";
import { markDemoReady, setIncidents, setIncidentsFailed, setIncidentsLoading, useIncidentsSnapshot } from "./incidentsStore";
import { mapApiIncident } from "./mapApiIncident";

/**
 * Loads active incidents once per console session (and on "Check again", or after a change made
 * anywhere). Renders nothing.
 */
export function IncidentsSync({ workspaceId }: { workspaceId: string }) {
  const { reloadKey } = useIncidentsSnapshot();
  const dataRevision = useDataRevision();

  useEffect(() => {
    const api = new ApiClient({ workspaceId });
    if (!api.isConfigured()) {
      markDemoReady();
      return;
    }
    let cancelled = false;
    setIncidentsLoading();
    (async () => {
      try {
        await api.bootstrapDemo();
        const rows = await api.listIncidents();
        if (!cancelled) setIncidents(rows.map(mapApiIncident));
      } catch (error) {
        if (!cancelled) setIncidentsFailed(describeApiError(error, { mode: "loading", subject: "incidents" }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [workspaceId, reloadKey, dataRevision]);

  return null;
}
