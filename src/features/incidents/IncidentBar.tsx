"use client";

import { useState } from "react";
import { Button, Notice } from "@/components/ui";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { formatUtc } from "@/lib/format";
import { IncidentDialog, useIncidentApi } from "./IncidentDialog";
import { activeWorkspaceIncident, asSentence } from "./incidentRules";
import { reloadIncidents, useIncidentsSnapshot } from "./incidentsStore";

/** Shown on every console page. Agent freezes appear on the agent and on Home, not here. */
export function IncidentBar({ role, workspaceId }: { role: SessionRole; workspaceId: string }) {
  const { incidents, load } = useIncidentsSnapshot();
  const api = useIncidentApi(workspaceId);
  const [clearing, setClearing] = useState(false);
  const active = activeWorkspaceIncident(incidents);

  return (
    <>
    <div aria-live="polite">
      {load.status === "failed" && load.failure ? (
        <Notice tone="warning" className="mb-6">
          <p>Could not check whether payments are stopped. {load.failure.text}</p>
          {load.failure.retryable ? (
            <Button variant="secondary" className="mt-2" onClick={reloadIncidents}>
              Check again
            </Button>
          ) : null}
        </Notice>
      ) : null}

      {active ? (
        <div role="alert" className="mb-6 flex flex-wrap items-center gap-3 rounded-xl bg-bad-soft px-4 py-3 text-sm text-bad-ink">
          <p className="min-w-0 flex-1 basis-64 leading-relaxed">
            <strong className="font-semibold">All payments are blocked</strong> since {formatUtc(active.openedAt)} by{" "}
            {active.openedBy}: {asSentence(active.summary)}{api === null ? " Demo session: this applies in this browser tab only." : ""}
          </p>
          {can(role, WorkspacePermissions.INCIDENTS_WRITE) ? (
            <Button variant="secondary" onClick={() => setClearing(true)}>
              Resume payments
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>

    {clearing && active ? (
      <IncidentDialog mode="clear" scope={{ kind: "workspace" }} incident={active} api={api} onClose={() => setClearing(false)} />
    ) : null}
    </>
  );
}
