"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { formatUtc } from "@/lib/format";
import { IncidentDialog, useIncidentApi } from "./IncidentDialog";
import { activeAgentIncident, asSentence } from "./incidentRules";
import { useIncidentsSnapshot } from "./incidentsStore";

type AgentRef = { id: string; name: string; status: "ACTIVE" | "PAUSED" | "REVOKED" };

/** The emergency version of pause: opens an agent-scoped incident with a recorded reason. */
export function FreezeAgentControl({ agent, role, workspaceId }: { agent: AgentRef; role: SessionRole; workspaceId: string }) {
  const { incidents, load } = useIncidentsSnapshot();
  const api = useIncidentApi(workspaceId);
  const [mode, setMode] = useState<"open" | "clear" | null>(null);
  const frozen = activeAgentIncident(incidents, agent.id);
  const allowed = can(role, WorkspacePermissions.INCIDENTS_WRITE);
  const checking = load.status === "idle" || load.status === "loading";

  if (agent.status === "REVOKED") return null;
  if (!frozen && !allowed) return null;

  return (
    <div className="space-y-2">
      {frozen ? (
        <div role="status" className="rounded-xl bg-bad-soft px-4 py-3 text-sm leading-relaxed text-bad-ink">
          <strong className="font-semibold">Frozen</strong> since {formatUtc(frozen.openedAt)} by {frozen.openedBy}: {asSentence(frozen.summary)}{" "}
          New payment requests from {agent.name} are blocked.
        </div>
      ) : null}
      {allowed ? (
        frozen ? (
          <Button
            variant="secondary"
            className="w-full md:w-auto"
            aria-label={`Unfreeze ${agent.name}`}
            onClick={() => setMode("clear")}
          >
            Unfreeze agent
          </Button>
        ) : (
          <Button
            variant="danger"
            className="w-full md:w-auto"
            aria-label={`Freeze ${agent.name}`}
            disabled={checking}
            onClick={() => setMode("open")}
          >
            Freeze agent…
          </Button>
        )
      ) : null}
      {mode ? (
        <IncidentDialog
          mode={mode}
          scope={{ kind: "agent", agentId: agent.id, agentName: agent.name }}
          incident={frozen ?? undefined}
          api={api}
          onClose={() => setMode(null)}
        />
      ) : null}
    </div>
  );
}
