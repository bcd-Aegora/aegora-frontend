"use client";

import Link from "@/components/ui/HardLink";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NoMatchArt } from "@/components/art/Spot";
import { Button, ButtonLink, Card, EmptyState, Facts, Notice, SectionHeading, StatePanel, StatusBadge } from "@/components/ui";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { canOpen } from "@/features/dashboard/canOpen";
import { activeAgentIncident } from "@/features/incidents/incidentRules";
import { useIncidentsSnapshot } from "@/features/incidents/incidentsStore";
import { mapAgentPolicies } from "@/features/policies/mapApiPolicy";
import { INITIAL_POLICIES } from "@/features/policies/mockPolicies";
import type { AgentPolicy } from "@/features/policies/types";
import { mapApiTransactions } from "@/features/transactions/mapTransactions";
import { usePendingApprovals } from "@/features/approvals/approvalsStore";
import { DEMO_DAY, INITIAL_TRANSACTIONS } from "@/features/transactions/mockTransactions";
import type { Transaction } from "@/features/transactions/types";
import { ApiClient, ApiClientError } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { formatUtc } from "@/lib/format";
import { AgentActivitySection } from "./AgentActivitySection";
import { requestsForAgent, summarizeActivity } from "./agentActivity";
import { AgentControls } from "./AgentControls";
import type { DetailsPatch } from "./agentDetails";
import { AgentDetailsForm } from "./AgentDetailsForm";
import { AgentEmblem } from "./AgentEmblem";
import { activeRules, setupSteps } from "./agentRules";
import { AgentRulesCard } from "./AgentRulesCard";
import { AgentVaultCard } from "./AgentVaultCard";
import { AgentSetup } from "./AgentSetup";
import { CopyId } from "./CopyId";
import { mapApiAgent } from "./mapApiAgent";
import { INITIAL_AGENTS } from "./mockAgents";
import { STATUS_EFFECT, STATUS_LABEL, STATUS_TONE } from "./statusStyles";
import type { Agent, WalletCustody } from "./types";
import { useAgentLifecycle } from "./useAgentLifecycle";
import { useListingHref } from "./useListingHref";

type Loaded = {
  agent: Agent;
  /** Names of the workspace's other agents, so a rename cannot duplicate one. */
  otherNames: string[];
  policy: AgentPolicy | null;
  transactions: Transaction[];
  day: string;
};
type State =
  | { kind: "loading" }
  | { kind: "ready"; data: Loaded }
  | { kind: "missing" }
  | { kind: "failed"; failure: ApiFailure };

/** Success messages are confirmation, not state: let them fade. */
const SAVED_DISMISS_MS = 6000;

const CUSTODY_LABEL: Record<WalletCustody, string> = {
  TEST_BOUNDED: "Bounded test",
  SELF_CUSTODY: "Self-custody",
  CUSTODIAL: "Custodial",
};

/** A 404 means "no such agent in this workspace"; any other failure is still a real error. */
function notFoundAsNull(error: unknown): null {
  if (error instanceof ApiClientError && error.status === 404) return null;
  throw error;
}

function utcDay(iso = new Date().toISOString()): string {
  return iso.slice(0, 10);
}

function BackLink() {
  const href = useListingHref();
  return (
    <Link
      href={href}
      className="inline-flex min-h-9 items-center gap-1.5 rounded-md text-sm font-semibold text-brand-muted transition hover:text-brand-indigo"
    >
      <span aria-hidden="true">←</span> All agents
    </Link>
  );
}

/** What a revoked or paused agent means for the rest of the page, said once at the top. */
function StatusNotice({ agent }: { agent: Agent }) {
  if (agent.status === "ACTIVE") return null;
  return (
    <Notice tone={agent.status === "REVOKED" ? "danger" : "warning"}>
      {agent.status === "REVOKED"
        ? `${agent.name} is revoked. It can never propose payments again, and its policy can no longer be changed.`
        : `${agent.name} is paused. New requests are refused until it is resumed.`}
    </Notice>
  );
}

export function AgentDetailPage({
  agentId,
  workspaceId = "ws_demo",
  role = "owner",
}: {
  agentId: string;
  workspaceId?: string;
  role?: SessionRole;
}) {
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  // The shell keeps this list fresh, so the rules panel can say what is still waiting.
  const approvals = usePendingApprovals();
  const live = api.isConfigured();
  const canReadPolicies = can(role, WorkspacePermissions.POLICIES_READ);
  const canWritePolicies = can(role, WorkspacePermissions.POLICIES_WRITE);
  const canReadAgents = can(role, WorkspacePermissions.AGENTS_READ);
  const canWriteAgents = can(role, WorkspacePermissions.AGENTS_WRITE);
  const [state, setState] = useState<State>({ kind: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const listHref = useListingHref();
  const { incidents } = useIncidentsSnapshot();
  const lifecycle = useAgentLifecycle({
    api,
    live,
    onUpdated: (next) =>
      setState((previous) =>
        previous.kind === "ready" && previous.data.agent.id === next.id
          ? { kind: "ready", data: { ...previous.data, agent: next } }
          : previous,
      ),
  });

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(null), SAVED_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [saved]);

  useEffect(() => {
    if (!canReadAgents) return;
    let cancelled = false;
    (async () => {
      setState({ kind: "loading" });
      if (!live) {
        const agent = INITIAL_AGENTS.find((item) => item.id === agentId);
        if (!agent) {
          setState({ kind: "missing" });
          return;
        }
        const policy = INITIAL_POLICIES.find((item) => item.agentId === agentId) ?? null;
        setState({
          kind: "ready",
          data: {
            agent,
            otherNames: INITIAL_AGENTS.filter((item) => item.id !== agentId).map((item) => item.name),
            policy,
            transactions: [...INITIAL_TRANSACTIONS],
            day: DEMO_DAY,
          },
        });
        return;
      }
      try {
        await api.bootstrapDemo();
        const [row, agents, providers, services, txs, receipts] = await Promise.all([
          api.getAgent(agentId).catch(notFoundAsNull),
          api.listAgents(),
          api.listProviders(),
          api.listServices(),
          api.listTransactions(),
          api.listReceipts(),
        ]);
        if (!row) {
          if (!cancelled) setState({ kind: "missing" });
          return;
        }
        // A policy read failure is not "no policy": say the policy is unknown rather than guess.
        const policyRows = canReadPolicies ? await api.listPolicies(agentId) : [];
        const transactions = mapApiTransactions({
          rows: txs,
          agents,
          services,
          providers,
          receipts,
        });
        if (!cancelled) {
          setState({
            kind: "ready",
            data: {
              agent: mapApiAgent(row),
              otherNames: agents.filter((item) => item.id !== agentId).map((item) => item.name),
              policy: mapAgentPolicies(row, policyRows),
              transactions,
              day: utcDay(),
            },
          });
        }
      } catch (error) {
        if (!cancelled) {
          setState({ kind: "failed", failure: describeApiError(error, { mode: "loading", subject: "agents" }) });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, live, agentId, canReadAgents, canReadPolicies, reloadKey]);

  const ready = state.kind === "ready" ? state.data : null;
  const requests = useMemo(
    () =>
      ready
        ? requestsForAgent(ready.transactions, { id: ready.agent.id, name: ready.agent.name })
        : [],
    [ready],
  );
  const activity = useMemo(
    () => summarizeActivity(requests, ready?.day ?? DEMO_DAY),
    [requests, ready?.day],
  );

  const saveDetails = useCallback(
    async (patch: DetailsPatch): Promise<string | null> => {
      if (!ready) return null;
      const before = ready.agent;
      let next: Agent;
      try {
        next = live
          ? mapApiAgent(await api.updateAgent(before.id, patch))
          : {
              ...before,
              ...patch,
              walletLabel: patch.walletLabel ?? before.walletLabel,
              updatedAt: new Date().toISOString(),
            };
      } catch (error) {
        return describeApiError(error, { mode: "saving", subject: "agents" }).text;
      }
      setState((previous) =>
        previous.kind === "ready" && previous.data.agent.id === next.id
          ? {
              kind: "ready",
              data: {
                ...previous.data,
                agent: next,
                // Rows show the agent's name, so a rename has to reach the ones already loaded.
                transactions: previous.data.transactions.map((tx) =>
                  (tx.agentId ? tx.agentId === before.id : tx.agentName === before.name)
                    ? { ...tx, agentName: next.name }
                    : tx,
                ),
              },
            }
          : previous,
      );
      setSaved(live ? `Saved changes to ${next.name}.` : `Saved changes to ${next.name} (local demo).`);
      return null;
    },
    [api, live, ready],
  );

  const closeEditor = () => {
    setEditing(false);
    // The button is re-enabled on the next paint; focus it after that.
    requestAnimationFrame(() => editButtonRef.current?.focus());
  };

  if (!canReadAgents) {
    return (
      <StatePanel
        kind="denied"
        title="You cannot view agents"
        actions={<ButtonLink href="/overview" variant="secondary">Back to overview</ButtonLink>}
      >
        Your role does not include agent access. Nothing was changed, and no funds moved.
      </StatePanel>
    );
  }

  if (state.kind === "loading") return <PageSkeleton />;

  if (state.kind === "failed") {
    return (
      <StatePanel
        kind="error"
        title="Could not load this agent"
        actions={
          <>
            {state.failure.retryable ? (
              <Button onClick={() => setReloadKey((key) => key + 1)}>Try again</Button>
            ) : null}
            <ButtonLink href={listHref} variant="secondary">Back to agents</ButtonLink>
          </>
        }
      >
        {state.failure.text} The agent was not changed.
      </StatePanel>
    );
  }

  if (state.kind === "missing") {
    return (
      <section className="space-y-5">
        <BackLink />
        <EmptyState
          art={<NoMatchArt className="w-32" />}
          title="Agent not found"
          description={
            live
              ? "No agent with this ID exists in this workspace. It may have been mistyped."
              : "Demo agents created in the list are kept in memory only, so they are gone after leaving the page."
          }
          action={<ButtonLink href={listHref} variant="secondary">Back to agents</ButtonLink>}
        />
      </section>
    );
  }

  const { agent, otherNames, policy, transactions, day } = state.data;
  const current = activeRules(policy);
  const revoked = agent.status === "REVOKED";
  const frozen = !revoked && activeAgentIncident(incidents, agent.id) !== null;

  return (
    <section className="space-y-5 sm:space-y-6">
      <BackLink />

      <header className="flex flex-wrap items-start gap-4">
        <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-white">
          <AgentEmblem id={agent.id} className="size-12" />
        </span>
        <div className="min-w-0 flex-1 basis-60">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="mr-1 font-display text-[1.75rem] leading-[1.1] tracking-tight break-words text-ink sm:text-[2.2rem]">
              {agent.name}
            </h1>
            <StatusBadge tone={STATUS_TONE[agent.status]}>{STATUS_LABEL[agent.status]}</StatusBadge>
            {frozen ? <StatusBadge tone="danger">Frozen</StatusBadge> : null}
          </div>
          <p className="mt-1.5 max-w-2xl text-[0.98rem] leading-relaxed text-brand-muted">
            {frozen ? "Frozen. New payment requests are blocked until it is unfrozen." : STATUS_EFFECT[agent.status]}
          </p>
          <div className="-ml-1.5 mt-1">
            <CopyId id={agent.id} />
          </div>
        </div>
        {canWriteAgents && !revoked ? (
          <Button
            ref={editButtonRef}
            variant="secondary"
            aria-expanded={editing}
            aria-controls="agent-details-form"
            disabled={editing}
            onClick={() => setEditing(true)}
          >
            Edit details
          </Button>
        ) : null}
      </header>

      {editing ? (
        <AgentDetailsForm agent={agent} otherNames={otherNames} onSave={saveDetails} onClose={closeEditor} />
      ) : null}

      {/* Always in the DOM so screen readers announce the message when it appears. */}
      <div role="status" className="empty:hidden">
        {saved ? <Notice tone="success">{saved}</Notice> : null}
      </div>

      <StatusNotice agent={agent} />

      {/* A paused or frozen agent that already has rules is not "ready for its first request". */}
      {!revoked && canReadPolicies && (current === null || (agent.status === "ACTIVE" && !frozen)) ? (
        <AgentSetup
          steps={setupSteps({ hasRules: current !== null, requestCount: activity.total })}
          agentId={agent.id}
          canWriteRules={canWritePolicies}
          canConnect={canOpen(role, "/developers")}
        />
      ) : null}

      <AgentControls
        agent={agent}
        role={role}
        workspaceId={workspaceId}
        busy={lifecycle.busyId === agent.id}
        confirming={lifecycle.confirmingId === agent.id}
        context={{ policyVersion: current?.version }}
        onSetStatus={(status) => void lifecycle.setStatus(agent, status)}
        onAskRevoke={() => lifecycle.askRevoke(agent.id)}
        onCancelRevoke={lifecycle.cancelRevoke}
      />

      <div role="status" className="empty:hidden">
        {lifecycle.feedback ? <Notice tone={lifecycle.feedback.tone}>{lifecycle.feedback.text}</Notice> : null}
      </div>

      <AgentRulesCard
        agent={agent}
        policy={policy}
        transactions={transactions}
        day={day}
        approvals={approvals}
        canRead={canReadPolicies}
        canWrite={canWritePolicies}
      />

      {live ? <AgentVaultCard api={api} agentId={agent.id} /> : null}

      <AgentActivitySection
        agent={agent}
        requests={requests}
        summary={activity}
        canSeePayments={canOpen(role, "/transactions")}
        canSeeApprovals={canOpen(role, "/approvals")}
      />

      <Card className="space-y-4">
        <SectionHeading title="Wallet and details" hint="Where this agent's payments would come from." />
        <Facts
          columns={3}
          items={[
            { label: "Wallet", value: agent.walletLabel },
            { label: "Public address", value: agent.walletAddress ?? "Not associated yet" },
            { label: "Network", value: agent.network },
            { label: "Custody", value: agent.walletCustody ? CUSTODY_LABEL[agent.walletCustody] : "—" },
            { label: "Wallet provider", value: agent.walletProvider ?? "—" },
            { label: "Last changed", value: <time dateTime={agent.updatedAt}>{formatUtc(agent.updatedAt)}</time> },
          ]}
        />
        <p className="text-xs text-brand-muted">
          Keys never reach this page. The backend signs and settles; this view only shows labels.
          {agent.walletCustody === "TEST_BOUNDED"
            ? " For a bounded test wallet, the wallet provider is demo metadata, not a custody vendor."
            : null}
        </p>
      </Card>
    </section>
  );
}
