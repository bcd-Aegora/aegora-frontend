"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Button,
  ButtonLink,
  Card,
  EmptyState,
  Facts,
  Notice,
  SectionHeading,
  Stat,
  StatePanel,
  StatusBadge,
} from "@/components/ui";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { formatUtc, shortHash } from "@/lib/format";
import { FreezeAgentControl } from "@/features/incidents/FreezeAgentControl";
import { mapAgentPolicies } from "@/features/policies/mapApiPolicy";
import { INITIAL_POLICIES } from "@/features/policies/mockPolicies";
import { ruleFacts } from "@/features/policies/policyDraft";
import type { AgentPolicy } from "@/features/policies/types";
import { RequestRow } from "@/features/transactions/RequestRow";
import { mapApiTransactions } from "@/features/transactions/mapTransactions";
import { DEMO_DAY, INITIAL_TRANSACTIONS } from "@/features/transactions/mockTransactions";
import type { Transaction } from "@/features/transactions/types";
import { requestsForAgent, summarizeActivity } from "./agentActivity";
import { AgentActions } from "./AgentActions";
import { AgentSeal } from "./AgentSeal";
import { AgentSpend } from "./AgentSpend";
import { CopyId } from "./CopyId";
import { mapApiAgent } from "./mapApiAgent";
import { INITIAL_AGENTS } from "./mockAgents";
import { STATUS_EFFECT, STATUS_LABEL, STATUS_TONE } from "./statusStyles";
import type { Agent } from "./types";
import { useAgentLifecycle } from "./useAgentLifecycle";

type Loaded = {
  agent: Agent;
  policy: AgentPolicy | null;
  transactions: Transaction[];
  day: string;
};
type State =
  | { kind: "loading" }
  | { kind: "ready"; data: Loaded }
  | { kind: "missing" }
  | { kind: "failed"; failure: ApiFailure };

/** How many recent requests the page shows before pointing at the full ledger. */
const RECENT_LIMIT = 5;

function utcDay(iso = new Date().toISOString()): string {
  return iso.slice(0, 10);
}

function BackLink() {
  return (
    <Link
      href="/agents"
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
  const live = api.isConfigured();
  const canReadPolicies = can(role, WorkspacePermissions.POLICIES_READ);
  const canReadAgents = can(role, WorkspacePermissions.AGENTS_READ);
  const [state, setState] = useState<State>({ kind: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const canLifecycle = can(role, WorkspacePermissions.AGENTS_LIFECYCLE);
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
            policy,
            transactions: [...INITIAL_TRANSACTIONS],
            day: DEMO_DAY,
          },
        });
        return;
      }
      try {
        await api.bootstrapDemo();
        const [agents, providers, services, txs, receipts] = await Promise.all([
          api.listAgents(),
          api.listProviders(),
          api.listServices(),
          api.listTransactions(),
          api.listReceipts(),
        ]);
        const row = agents.find((item) => item.id === agentId);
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
            <ButtonLink href="/agents" variant="secondary">Back to agents</ButtonLink>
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
          title="Agent not found"
          description={
            live
              ? "No agent with this ID exists in this workspace. It may have been mistyped."
              : "Demo agents created in the list are kept in memory only, so they are gone after leaving the page."
          }
          action={<ButtonLink href="/agents" variant="secondary">Back to agents</ButtonLink>}
        />
      </section>
    );
  }

  const { agent, policy, transactions, day } = state.data;
  const current = policy?.versions[0];
  const history = policy?.versions ?? [];

  return (
    <section className="space-y-6 sm:space-y-8">
      <BackLink />

      <header className="flex flex-wrap items-start gap-4 sm:gap-5">
        <AgentSeal name={agent.name} status={agent.status} size="xl" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-[1.95rem] leading-[1.05] tracking-tight break-words text-ink sm:text-[2.55rem]">
              {agent.name}
            </h1>
            <StatusBadge tone={STATUS_TONE[agent.status]}>{STATUS_LABEL[agent.status]}</StatusBadge>
          </div>
          <div className="-ml-1.5 mt-1">
            <CopyId id={agent.id} />
          </div>
          <p className="mt-3 max-w-2xl text-[0.98rem] leading-relaxed text-brand-muted">
            {STATUS_EFFECT[agent.status]}
          </p>
        </div>
      </header>

      <StatusNotice agent={agent} />
      <FreezeAgentControl agent={agent} role={role} workspaceId={workspaceId} />

      {agent.status !== "REVOKED" ? (
        canLifecycle ? (
          <AgentActions
            agent={agent}
            busy={lifecycle.busyId === agent.id}
            confirming={lifecycle.confirmingId === agent.id}
            canLifecycle
            context={{ policyVersion: current?.status === "ACTIVE" ? current.version : undefined }}
            onSetStatus={(status) => void lifecycle.setStatus(agent, status)}
            onAskRevoke={() => lifecycle.askRevoke(agent.id)}
            onCancelRevoke={lifecycle.cancelRevoke}
          />
        ) : (
          <p className="text-sm text-brand-muted">Only owners can pause, resume or revoke an agent.</p>
        )
      ) : null}

      {/* Always in the DOM so screen readers announce the message when it appears. */}
      <div role="status">
        {lifecycle.feedback ? <Notice tone={lifecycle.feedback.tone}>{lifecycle.feedback.text}</Notice> : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Requests" value={activity.total} hint="All time, from the ledger" href="/transactions" />
        <Stat
          label="Settled"
          value={activity.settled}
          hint={`${activity.settledOnDay.toFixed(2)} ${current?.rules.asset ?? "USDC"} settled today`}
        />
        <Stat
          label="Waiting on a reviewer"
          value={activity.waiting}
          hint={[
            activity.stopped > 0 ? `${activity.stopped} stopped without moving funds` : "Nothing stopped",
            activity.unknown > 0 ? `${activity.unknown} with settlement unconfirmed` : null,
          ].filter(Boolean).join(" · ")}
          href={activity.waiting > 0 ? "/approvals" : undefined}
          attention={activity.waiting > 0}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <SectionHeading title="Wallet" hint="Where this agent's payments would come from." />
          <Facts
            items={[
              { label: "Wallet", value: agent.walletLabel },
              {
                label: "Address",
                value: agent.walletAddress ?? "Not associated yet",
              },
              {
                label: "Custody",
                value:
                  agent.walletCustody === "TEST_BOUNDED"
                    ? "Bounded test"
                    : agent.walletCustody === "SELF_CUSTODY"
                      ? "Self-custody"
                      : agent.walletCustody === "CUSTODIAL"
                        ? "Custodial"
                        : "—",
              },
              { label: "Wallet provider", value: agent.walletProvider ?? "—" },
              { label: "Network", value: agent.network },
              { label: "Last changed", value: <time dateTime={agent.updatedAt}>{formatUtc(agent.updatedAt)}</time> },
              { label: "Agent ID", value: <span className="font-mono text-xs">{agent.id}</span> },
            ]}
          />
          <p className="text-xs text-brand-muted">
            Keys never reach this page. The backend signs and settles; this view only shows labels.
          </p>
        </Card>

        <Card className="space-y-4">
          <SectionHeading title="Today's budget" hint="Display only. The backend enforces the real limit." />
          {agent.status === "REVOKED" ? (
            <p className="text-sm text-brand-muted">A revoked agent has no budget to spend.</p>
          ) : (
            <AgentSpend
              agentId={agent.id}
              agentName={agent.name}
              ledger={{
                rules: current?.rules ?? null,
                transactions,
                day,
                agentId: agent.id,
              }}
            />
          )}
          {live ? (
            <p className="text-xs text-brand-muted">
              Settled spend is from the workspace ledger. The backend still enforces the real budget.
            </p>
          ) : null}
        </Card>
      </div>

      <Card className="space-y-4">
        <SectionHeading
          title="Spending rules"
          hint={
            current
              ? `Version ${current.version} (${current.status.toLowerCase()}), published ${formatUtc(current.publishedAt)} by ${current.publishedBy}.`
              : undefined
          }
          action={
            can(role, WorkspacePermissions.POLICIES_WRITE) && agent.status !== "REVOKED" ? (
              <ButtonLink href="/policies" variant="secondary">
                {current ? "Edit on policies" : "Publish first policy"}
              </ButtonLink>
            ) : undefined
          }
        />
        {!canReadPolicies ? (
          <Notice tone="warning">Your role cannot read policies, so the rules are hidden. The backend still applies them.</Notice>
        ) : current ? (
          <>
            <Facts columns={3} items={ruleFacts(current.rules)} />
            <p className="text-xs text-brand-muted">
              Policy hash <code className="font-mono">{shortHash(current.hash)}</code>
              {current.anchored ? " · committed on-chain as evidence" : " · not yet committed on-chain"}
            </p>
          </>
        ) : (
          <EmptyState
            title="No policy yet"
            description="Without a published policy this agent has no budget, and its requests cannot be approved to settle."
          />
        )}
      </Card>

      {history.length > 1 ? (
        <Card className="space-y-4">
          <SectionHeading
            title="Policy history"
            hint="Versions are immutable. Each decision keeps citing the version that made it."
          />
          <ol className="divide-y divide-ink/5">
            {history.map((version) => (
              <li key={version.version} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
                <span className="font-display text-base font-semibold tabular-nums">v{version.version}</span>
                <StatusBadge tone={version.status === "ACTIVE" ? "success" : version.status === "RETIRED" ? "danger" : "neutral"}>
                  {version.status === "ACTIVE" ? "Active" : version.status === "RETIRED" ? "Retired" : "Superseded"}
                </StatusBadge>
                <span className="min-w-0 flex-1 text-sm text-brand-muted">
                  {formatUtc(version.publishedAt)} · {version.publishedBy}
                </span>
                <code className="font-mono text-xs text-brand-muted">{shortHash(version.hash)}</code>
              </li>
            ))}
          </ol>
        </Card>
      ) : null}

      <Card className="space-y-2 !p-0">
        <div className="p-4 pb-2 sm:p-5 sm:pb-2">
          <SectionHeading
            title="Recent requests"
            hint="Each row shows the amount, provider and decision. Open one for its full evidence trail."
            action={
              requests.length > RECENT_LIMIT ? (
                <ButtonLink href="/transactions" variant="secondary">
                  See all {requests.length}
                </ButtonLink>
              ) : undefined
            }
          />
        </div>
        {requests.length === 0 ? (
          <div className="p-4 pt-0 sm:p-5 sm:pt-0">
            <EmptyState
              title="No requests yet"
              description={
                agent.status === "ACTIVE"
                  ? "When this agent asks to pay, the request and its decision show up here."
                  : "This agent has not asked to pay, and it cannot while it is not active."
              }
            />
          </div>
        ) : (
          <ul className="divide-y divide-ink/5">
            {requests.slice(0, RECENT_LIMIT).map((tx) => (
              <RequestRow key={tx.id} tx={tx} variant="compact" />
            ))}
          </ul>
        )}
      </Card>
    </section>
  );
}
