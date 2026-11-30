"use client";

import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ListHeader } from "@/components/ui/ListRow";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Term } from "@/components/ui/Term";
import { activeAgentIncident } from "@/features/incidents/incidentRules";
import { useIncidentsSnapshot } from "@/features/incidents/incidentsStore";
import { mapAgentPolicies } from "@/features/policies/mapApiPolicy";
import { INITIAL_POLICIES } from "@/features/policies/mockPolicies";
import { mapApiTransactions } from "@/features/transactions/mapTransactions";
import { DEMO_DAY, INITIAL_TRANSACTIONS } from "@/features/transactions/mockTransactions";
import { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import type { ApiAgent } from "@/lib/api/types";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { mapWithConcurrency } from "@/lib/concurrency";
import { NoMatchArt } from "./AgentArt";
import { AgentOverview } from "./AgentOverview";
import { AGENT_GRID, AgentRow } from "./AgentRow";
import { AgentTile, type SpendState } from "./AgentTile";
import { AgentToolbar } from "./AgentToolbar";
import { DEFAULT_QUERY, PAGE_SIZE, isNarrowed, listAgents, networksOf, type ListingQuery } from "./agentListing";
import { validateAgentName } from "./agentName";
import { needsRules, rulesStateFrom, type RulesById } from "./agentRules";
import { HowItWorks } from "./HowItWorks";
import { mapApiAgent } from "./mapApiAgent";
import { INITIAL_AGENTS } from "./mockAgents";
import {
  NEW_AGENT_NETWORK,
  NEW_AGENT_WALLET,
  NEW_AGENT_WALLET_CUSTODY,
  NEW_AGENT_WALLET_PROVIDER,
  NewAgentPanel,
} from "./NewAgentPanel";
import { NextStepCard } from "./NextStepCard";
import type { Agent, AgentStatus } from "./types";
import { useAgentLifecycle } from "./useAgentLifecycle";
import { useAgentView } from "./useAgentView";

/** How many agents' spending rules are fetched at once. */
const RULES_CONCURRENCY = 6;

/** How long a freshly created agent's row keeps its highlight ring. */
const NEW_AGENT_CUE_MS = 2200;

const HEADINGS = ["Agent", "Status", "Spending rules", "Last changed"] as const;

/** As many columns as fit, so cards stay readable whether the side rail is open or closed. */
const CARD_GRID = "grid grid-cols-[repeat(auto-fill,minmax(min(100%,17.5rem),1fr))] gap-3";

const DEMO_SPEND: SpendState = { kind: "ready", transactions: INITIAL_TRANSACTIONS, day: DEMO_DAY };

const DEMO_RULES: RulesById = Object.fromEntries(
  INITIAL_AGENTS.map((agent) => [
    agent.id,
    rulesStateFrom(INITIAL_POLICIES.find((policy) => policy.agentId === agent.id) ?? null),
  ]),
);

function nextId(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 24);
  return `agt_${slug || "agent"}_${Date.now().toString(36)}`;
}

function CardSkeleton() {
  return (
    <li className="glass-thin rounded-[1.35rem] p-4 sm:p-5" aria-hidden="true">
      <div className="space-y-4 motion-safe:animate-pulse">
        <div className="flex items-center gap-3">
          <div className="size-14 rounded-2xl bg-brand-indigo/10" />
          <div className="h-4 w-32 rounded bg-brand-indigo/10" />
        </div>
        <div className="h-8 w-40 rounded bg-brand-indigo/10" />
        <div className="h-2 rounded-full bg-brand-indigo/10" />
        <div className="h-14 rounded-xl bg-brand-indigo/10" />
        <div className="h-11 w-24 rounded-xl bg-brand-indigo/10" />
      </div>
    </li>
  );
}

/** Same footprint as a real row so the page does not jump when data arrives. */
function RowSkeleton() {
  return (
    <li className="glass-thin rounded-2xl p-4 md:py-3.5" aria-hidden="true">
      <div className="flex items-center gap-4 motion-safe:animate-pulse">
        <div className="size-10 rounded-xl bg-brand-indigo/10" />
        <div className="space-y-2">
          <div className="h-4 w-40 rounded bg-brand-indigo/10" />
          <div className="h-3 w-24 rounded bg-brand-indigo/10" />
        </div>
        <div className="ml-auto h-11 w-24 rounded-xl bg-brand-indigo/10" />
      </div>
    </li>
  );
}

export function AgentsPage({
  workspaceId = "ws_demo",
  role = "owner",
}: {
  workspaceId?: string;
  role?: SessionRole;
}) {
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  const live = api.isConfigured();
  const canWrite = can(role, WorkspacePermissions.AGENTS_WRITE);
  const canLifecycle = can(role, WorkspacePermissions.AGENTS_LIFECYCLE);
  const canReadRules = can(role, WorkspacePermissions.POLICIES_READ);
  const canWriteRules = can(role, WorkspacePermissions.POLICIES_WRITE);
  const canReadPayments = can(role, WorkspacePermissions.PAYMENTS_READ);
  const [view, setView] = useAgentView();

  const [agents, setAgents] = useState<Agent[]>(live ? [] : INITIAL_AGENTS);
  const [rules, setRules] = useState<RulesById>(live || !canReadRules ? {} : DEMO_RULES);
  const [loading, setLoading] = useState(live);
  const [spend, setSpend] = useState<SpendState | undefined>(
    !canReadPayments ? undefined : live ? { kind: "loading" } : DEMO_SPEND,
  );
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [query, setQuery] = useState<ListingQuery>(DEFAULT_QUERY);
  // How many matching rows are on screen. Any change to the query starts again from one page.
  const [shown, setShown] = useState(PAGE_SIZE);
  const [justCreatedId, setJustCreatedId] = useState<string | null>(null);
  const [nextStep, setNextStep] = useState<{ id: string; name: string } | null>(null);
  // The create form is on demand: the list is what people come here for.
  const [creating, setCreating] = useState(false);
  const [creatingBusy, setCreatingBusy] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const newButtonRef = useRef<HTMLButtonElement>(null);
  // A failed load must not render as "No agents yet": the real list is unknown.
  const [loadFailure, setLoadFailure] = useState<ApiFailure | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const agentRowsRef = useRef(new Map<string, ApiAgent>());
  /** Bumped when a load run starts and when it is cleaned up, so late retries can tell they are stale. */
  const runRef = useRef(0);
  const { incidents } = useIncidentsSnapshot();

  const lifecycle = useAgentLifecycle({
    api,
    live,
    onUpdated: (next) => setAgents((current) => current.map((item) => (item.id === next.id ? next : item))),
  });

  /** Fetches one agent's rules and merges the answer into state. Never throws. */
  const loadRules = useCallback(
    async (agent: ApiAgent, isStale: () => boolean) => {
      if (isStale()) return;
      setRules((current) => ({ ...current, [agent.id]: { kind: "loading" } }));
      try {
        const rows = await api.listPolicies(agent.id);
        if (isStale()) return;
        setRules((current) => ({ ...current, [agent.id]: rulesStateFrom(mapAgentPolicies(agent, rows)) }));
      } catch (error) {
        if (isStale()) return;
        const failure = describeApiError(error, { mode: "loading", subject: "policies" });
        setRules((current) => ({ ...current, [agent.id]: { kind: "failed", failure } }));
      }
    },
    [api],
  );

  /** Fetches the payments behind "settled today". Never throws, and never holds up the list. */
  const loadSpend = useCallback(
    async (rows: readonly ApiAgent[], isStale: () => boolean) => {
      if (isStale()) return;
      setSpend({ kind: "loading" });
      try {
        const payments = await api.listTransactions();
        if (isStale()) return;
        setSpend({
          kind: "ready",
          transactions: mapApiTransactions({ rows: payments, agents: rows, services: [] }),
          day: new Date().toISOString().slice(0, 10),
        });
      } catch {
        if (!isStale()) setSpend({ kind: "failed" });
      }
    },
    [api],
  );

  useEffect(() => {
    if (!live) return;
    runRef.current += 1;
    let cancelled = false;
    const isStale = () => cancelled;
    (async () => {
      setLoading(true);
      try {
        await api.bootstrapDemo();
        const rows = await api.listAgents();
        if (cancelled) return;
        agentRowsRef.current = new Map(rows.map((row) => [row.id, row]));
        setAgents(rows.map(mapApiAgent));
        setLoadFailure(null);
        setLoading(false);
        // The list appears at once; each row's rules stream in after it.
        const wanted = canReadRules ? rows.filter((row) => row.status !== "REVOKED") : [];
        setRules(Object.fromEntries(wanted.map((row) => [row.id, { kind: "loading" as const }])));
        if (canReadPayments) void loadSpend(rows, isStale);
        await mapWithConcurrency(wanted, RULES_CONCURRENCY, (row) => loadRules(row, isStale));
      } catch (error) {
        if (!cancelled) {
          setLoadFailure(describeApiError(error, { mode: "loading", subject: "agents" }));
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
      runRef.current += 1;
    };
  }, [api, live, reloadKey, canReadRules, canReadPayments, loadRules, loadSpend]);

  useEffect(() => {
    if (!justCreatedId) return;
    const timer = setTimeout(() => setJustCreatedId(null), NEW_AGENT_CUE_MS);
    return () => clearTimeout(timer);
  }, [justCreatedId]);

  const retryRules = (agentId: string) => {
    const row = agentRowsRef.current.get(agentId);
    const run = runRef.current;
    if (row) void loadRules(row, () => runRef.current !== run);
  };

  const retrySpend = () => {
    const run = runRef.current;
    void loadSpend([...agentRowsRef.current.values()], () => runRef.current !== run);
  };

  const updateQuery = (patch: Partial<ListingQuery>) => {
    setQuery((current) => ({ ...current, ...patch }));
    setShown(PAGE_SIZE);
  };
  /** Resets search and filters but keeps the chosen sort: sorting is a preference, not a filter. */
  const clearFilters = () => {
    setQuery((current) => ({ ...DEFAULT_QUERY, sort: current.sort }));
    setShown(PAGE_SIZE);
  };

  const matches = useMemo(() => listAgents(agents, query, rules), [agents, query, rules]);
  const visible = matches.slice(0, shown);
  const networks = useMemo(() => networksOf(agents), [agents]);
  const narrowed = isNarrowed(query);
  const remaining = matches.length - visible.length;
  const missingRules = agents.filter((agent) => needsRules(agent, rules)).length;
  const rulesGap = Object.values(rules).some((state) => state.kind === "loading")
    ? "loading"
    : Object.values(rules).some((state) => state.kind === "failed")
      ? "failed"
      : null;

  const counts = agents.reduce(
    (acc, agent) => {
      acc[agent.status] += 1;
      return acc;
    },
    { ACTIVE: 0, PAUSED: 0, REVOKED: 0 } as Record<AgentStatus, number>,
  );

  // With no agents the form is the whole point of the page, so it opens by itself and cannot be dismissed.
  const emptyFleet = !loading && !loadFailure && agents.length === 0;
  const formOpen = creating || emptyFleet;
  const closeForm = () => {
    setCreating(false);
    setName("");
    setNameError(null);
    setCreateError(null);
    newButtonRef.current?.focus();
  };

  /** After creating, show the default view (newest first) and say what to do next. */
  const finishCreate = (created: Agent) => {
    setAgents((current) => [created, ...current]);
    setRules((current) => (canReadRules ? { ...current, [created.id]: { kind: "none" } } : current));
    setCreating(false);
    setName("");
    setQuery(DEFAULT_QUERY);
    setShown(PAGE_SIZE);
    setJustCreatedId(created.id);
    setNextStep({ id: created.id, name: created.name });
  };

  const onCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    lifecycle.clearFeedback();
    const trimmed = name.trim();
    // The panel already blocks these, but Enter or a stale list can still get here, so check again.
    const check = validateAgentName(
      trimmed,
      agents.map((agent) => agent.name),
    );
    if (!check.valid) {
      setNameError(check.message ?? "Name the agent (at least 2 characters).");
      return;
    }
    setCreateError(null);
    const wallet = {
      walletLabel: NEW_AGENT_WALLET,
      walletProvider: NEW_AGENT_WALLET_PROVIDER,
      walletCustody: NEW_AGENT_WALLET_CUSTODY,
      network: NEW_AGENT_NETWORK,
    };

    if (!live) {
      finishCreate({
        id: nextId(trimmed),
        name: trimmed,
        status: "ACTIVE",
        walletAddress: null,
        updatedAt: new Date().toISOString(),
        ...wallet,
      });
      return;
    }

    try {
      setCreatingBusy(true);
      const created = await api.createAgent({ name: trimmed, ...wallet });
      agentRowsRef.current.set(created.id, created);
      finishCreate(mapApiAgent(created));
    } catch (error) {
      // Keep the panel open with the name intact and say why, right next to the button.
      setCreateError(describeApiError(error, { mode: "saving", subject: "agents" }).text);
    } finally {
      setCreatingBusy(false);
    }
  };

  const showGuide = emptyFleet || guideOpen;
  const hasList = agents.length > 0;

  /** The same facts and actions, whichever layout draws them. */
  const itemProps = (agent: Agent) => ({
    agent,
    rules: rules[agent.id],
    frozen: activeAgentIncident(incidents, agent.id) !== null,
    busy: lifecycle.busyId === agent.id,
    canLifecycle,
    canWriteRules,
    saved: live || INITIAL_AGENTS.some((seed) => seed.id === agent.id),
    highlight: justCreatedId === agent.id,
    onSetStatus: (status: AgentStatus) => void lifecycle.setStatus(agent, status),
    onRetryRules: () => retryRules(agent.id),
  });

  return (
    <section className="space-y-5">
      <PageHeader
        compact
        title="Agents"
        description={
          <>
            An <Term id="agent" /> is software that can ask to pay. Only active agents can, and only inside their
            spending rules.
          </>
        }
        actions={
          <>
            {!live ? <StatusBadge tone="neutral">Demo data · local only</StatusBadge> : null}
            {!emptyFleet ? (
              <Button
                variant="ghost"
                aria-expanded={guideOpen}
                aria-controls="how-agents-work"
                onClick={() => setGuideOpen((open) => !open)}
              >
                {guideOpen ? "Hide guide" : "How it works"}
              </Button>
            ) : null}
            {canWrite && !emptyFleet ? (
              <Button
                ref={newButtonRef}
                aria-expanded={creating}
                aria-controls="new-agent-form"
                variant={creating ? "secondary" : "primary"}
                onClick={() => {
                  if (creating) {
                    closeForm();
                    return;
                  }
                  setNextStep(null);
                  setCreating(true);
                }}
              >
                {creating ? "Close" : "+ New agent"}
              </Button>
            ) : null}
          </>
        }
      />

      {showGuide ? <HowItWorks id="how-agents-work" /> : null}

      {canWrite && formOpen ? (
        <NewAgentPanel
          name={name}
          onNameChange={(value) => {
            setName(value);
            // Typing means the earlier failure no longer describes what is in the field.
            setCreateError(null);
            setNameError(null);
          }}
          onSubmit={onCreate}
          onCancel={emptyFleet ? undefined : closeForm}
          creating={creatingBusy}
          disabled={loading}
          existingNames={agents.map((agent) => agent.name)}
          fieldError={nameError}
          submitError={createError}
          autoFocus={!emptyFleet}
        />
      ) : null}

      {nextStep ? (
        <NextStepCard
          agentId={nextStep.id}
          agentName={nextStep.name}
          saved={live}
          canWriteRules={canWriteRules}
          onDismiss={() => setNextStep(null)}
        />
      ) : null}

      {!canWrite || !canLifecycle ? (
        <Notice tone="info">
          Your role can view agents but cannot create, pause or revoke them. Switch to Owner to do that.
        </Notice>
      ) : null}

      {loadFailure && !loading ? (
        <Notice tone={loadFailure.tone}>
          <p>{loadFailure.text}</p>
          {loadFailure.retryable ? (
            <Button variant="secondary" className="mt-2" onClick={() => setReloadKey((key) => key + 1)}>
              Try again
            </Button>
          ) : null}
        </Notice>
      ) : null}

      {hasList && !nextStep ? (
        <AgentOverview
          active={counts.ACTIVE}
          total={agents.length}
          missingRules={missingRules}
          rulesGap={rulesGap}
          showingMissing={query.needsRules}
          onShowMissing={() => updateQuery({ ...DEFAULT_QUERY, sort: query.sort, needsRules: true })}
        />
      ) : null}

      {hasList ? (
        <AgentToolbar
          query={query}
          onChange={updateQuery}
          counts={counts}
          total={agents.length}
          missingRules={missingRules}
          networks={networks}
          narrowed={narrowed}
          onClear={clearFilters}
          view={view}
          onViewChange={setView}
        />
      ) : null}

      {loading && !hasList ? (
        <div role="status" aria-live="polite">
          <span className="sr-only">Loading agents from API…</span>
          <ul className={view === "cards" ? CARD_GRID : "space-y-2"}>
            {[0, 1, 2].map((key) => (view === "cards" ? <CardSkeleton key={key} /> : <RowSkeleton key={key} />))}
          </ul>
        </div>
      ) : emptyFleet && !canWrite ? (
        <EmptyState title="No agents yet" description="An owner has to create the first one." />
      ) : !hasList ? null : visible.length === 0 ? (
        <EmptyState
          art={<NoMatchArt className="w-32" />}
          title="No agents match"
          description="Try another status or search term."
          action={
            <Button variant="secondary" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <div>
          <p role="status" className="sr-only">
            Showing {visible.length} of {matches.length} agents
          </p>
          {view === "cards" ? (
            <ul className={CARD_GRID} aria-busy={loading}>
              {visible.map((agent) => (
                <AgentTile key={agent.id} {...itemProps(agent)} spend={spend} onRetrySpend={retrySpend} />
              ))}
            </ul>
          ) : (
            <>
              <ListHeader grid={AGENT_GRID} headings={HEADINGS} />
              <ul className="space-y-2" aria-busy={loading}>
                {visible.map((agent) => (
                  <AgentRow key={agent.id} {...itemProps(agent)} />
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {remaining > 0 && !loading ? (
        <div className="flex flex-col items-center gap-2">
          <p className="text-sm text-brand-muted tabular-nums">
            Showing {visible.length} of {matches.length}
          </p>
          <Button variant="secondary" onClick={() => setShown((count) => count + PAGE_SIZE)}>
            Show {Math.min(PAGE_SIZE, remaining)} more
          </Button>
        </div>
      ) : null}

      {/* Pinned to the bottom so the result of a row action is seen wherever the list is scrolled. */}
      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-40 flex justify-center">
        {lifecycle.feedback ? (
          <Notice tone={lifecycle.feedback.tone} className="pointer-events-auto max-w-lg shadow-[var(--shadow-raise-2)]">
            {lifecycle.feedback.text}
          </Notice>
        ) : null}
      </div>
    </section>
  );
}
