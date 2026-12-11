"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, Notice, PageHeader, PermissionDenied, SectionHeading, StatusBadge } from "@/components/ui";
import { ApiClient } from "@/lib/api/client";
import { describeApiError } from "@/lib/api/describeApiError";
import type { ApiAgent, ApiPaidService, ApiProvider } from "@/lib/api/types";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import type { Loaded } from "./loaded";
import { LockedSection } from "./LockedSection";
import { PreflightConsole } from "./PreflightConsole";
import { QuickstartSection } from "./QuickstartSection";
import { ReasonCodesSection } from "./ReasonCodesSection";
import { effectiveId } from "./selectable";

export function DevelopersPage({ workspaceId, role }: { workspaceId: string; role: SessionRole }) {
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  const live = api.isConfigured();
  const allowed = can(role, WorkspacePermissions.PREFLIGHT_RUN);

  const [agents, setAgents] = useState<Loaded<ApiAgent>>(live ? { status: "loading" } : { status: "ready", items: [] });
  const [providers, setProviders] = useState<Loaded<ApiProvider>>(
    live ? { status: "loading" } : { status: "ready", items: [] },
  );
  const [services, setServices] = useState<Loaded<ApiPaidService>>(
    live ? { status: "loading" } : { status: "ready", items: [] },
  );
  const [agentId, setAgentId] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!live || !allowed) return;
    let cancelled = false;
    (async () => {
      const [a, p, s] = await Promise.allSettled([
        api.listAgents(),
        api.listProviders(),
        api.listServices(),
      ]);
      if (cancelled) return;
      setAgents(
        a.status === "fulfilled"
          ? { status: "ready", items: a.value }
          : { status: "failed", failure: describeApiError(a.reason, { mode: "loading", subject: "agents" }) },
      );
      setProviders(
        p.status === "fulfilled"
          ? { status: "ready", items: p.value }
          : { status: "failed", failure: describeApiError(p.reason, { mode: "loading", subject: "providers" }) },
      );
      setServices(
        s.status === "fulfilled"
          ? { status: "ready", items: s.value }
          : { status: "failed", failure: describeApiError(s.reason, { mode: "loading", subject: "services" }) },
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [api, live, allowed, reloadKey]);

  function retry() {
    setAgents({ status: "loading" });
    setProviders({ status: "loading" });
    setServices({ status: "loading" });
    setReloadKey((n) => n + 1);
  }

  if (!allowed) {
    return (
      <PermissionDenied title="Developers is not available to your role">
        Sending test requests needs the developer, admin or owner role.
      </PermissionDenied>
    );
  }

  // A stale or inactive selection (for example after a reload) counts as none.
  const selectedAgentId = agents.status === "ready" ? effectiveId(agents.items, agentId) : "";

  const failures = [agents, providers, services].flatMap((l) => (l.status === "failed" ? [l.failure] : []));

  return (
    <section className="space-y-10">
      <PageHeader
        title="Developers"
        eyebrow={
          <StatusBadge tone={live ? "success" : "neutral"}>
            {live ? "Live API" : "Demo mode · API not connected"}
          </StatusBadge>
        }
        description="Send a preflight for an agent, then copy the same call into your code."
        next="Pick an agent, send a preflight, and read the decision before you settle."
      />

      {failures.length > 0 ? (
        <Notice tone={failures.some((f) => f.tone === "danger") ? "danger" : failures[0].tone}>
          <p>{failures.map((f) => f.text).join(" ")}</p>
          {failures.some((f) => f.retryable) ? (
            <Button variant="secondary" onClick={retry}>
              Retry
            </Button>
          ) : null}
        </Notice>
      ) : null}

      <PreflightConsole
        api={api}
        live={live}
        canReadApprovals={can(role, WorkspacePermissions.APPROVALS_READ)}
        canExecutePayments={can(role, WorkspacePermissions.PAYMENTS_EXECUTE)}
        agents={agents}
        providers={providers}
        services={services}
        agentId={selectedAgentId}
        onAgentChange={setAgentId}
      />

      <QuickstartSection live={live} workspaceId={workspaceId} agentId={selectedAgentId} agents={agents} />

      <ReasonCodesSection />

      <section aria-label="API keys and webhooks" className="space-y-3">
        <SectionHeading title="API keys and webhooks" hint="Not available until the backend issues them." />
        <div className="grid gap-3 sm:grid-cols-2">
          <LockedSection title="API keys">
            The backend does not issue API keys yet. Until it does, requests use your signed-in workspace
            session and the workspace id header shown in the snippet. Nothing here creates or stores a key.
          </LockedSection>
          <LockedSection title="Webhooks">
            The backend does not send webhooks yet. For now, check Approvals and Payments in the console, or
            poll the audit timeline for a payment.
          </LockedSection>
        </div>
      </section>
    </section>
  );
}
