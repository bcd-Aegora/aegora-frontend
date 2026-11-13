"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { IncidentDialog, useIncidentApi } from "./IncidentDialog";
import { activeWorkspaceIncident } from "./incidentRules";
import { useIncidentsSnapshot } from "./incidentsStore";

/**
 * Owner/admin only (UX; the API decides). Hidden while a stop is active: the bar offers Resume.
 * Enabled when loading failed, because not knowing the current state must never block an emergency stop.
 */
export function StopPaymentsControl({ role, workspaceId }: { role: SessionRole; workspaceId: string }) {
  const { incidents, load } = useIncidentsSnapshot();
  const api = useIncidentApi(workspaceId);
  const [open, setOpen] = useState(false);

  if (!can(role, WorkspacePermissions.INCIDENTS_WRITE)) return null;
  if (activeWorkspaceIncident(incidents)) return null;

  const checking = load.status === "idle" || load.status === "loading";

  return (
    <>
      <Button
        variant="danger"
        className="min-h-11 min-w-11 px-3 md:min-h-11"
        aria-label="Stop all payments"
        title={checking ? "Checking whether payments are already stopped…" : "Stop all payments"}
        disabled={checking}
        onClick={() => setOpen(true)}
      >
        <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
          <rect x="3.5" y="3.5" width="9" height="9" rx="1.5" fill="currentColor" />
        </svg>
        <span className="hidden lg:inline">Stop all payments</span>
      </Button>
      {open ? <IncidentDialog mode="open" scope={{ kind: "workspace" }} api={api} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
