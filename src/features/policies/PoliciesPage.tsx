"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Button,
  ButtonLink,
  EmptyState,
  Notice,
  PageHeader,
  Pagination,
  StatusBadge,
  Term,
} from "@/components/ui";
import { paginate, rangeLabel } from "@/components/ui/paginationModel";
import { DailyBudgetArt, PaymentCapArt, ReviewThresholdArt, WalletArt } from "@/components/art/BudgetArt";
import { HowItWorksStrip, type HowItWorksStep } from "@/components/art/HowItWorksStrip";
import { NoMatchArt } from "@/components/art/Spot";
import { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import type { ApiAgent, ApiPolicyRules } from "@/lib/api/types";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { mapWithConcurrency } from "@/lib/concurrency";
import { emptyAgentPolicy, mapAgentPolicies } from "./mapApiPolicy";
import { INITIAL_POLICIES } from "./mockPolicies";
import { usePolicyModalHost } from "./PolicyModalHost";
import { PolicyTable, PolicyTableSkeleton } from "./PolicyTable";
import { PolicyToolbar } from "./PolicyToolbar";
import { withPublishedVersion } from "./policyDraft";
import {
  DEFAULT_QUERY,
  PAGE_SIZE,
  hasPolicy,
  isNarrowed,
  listPolicies,
  needsAttention,
  pageForAgent,
  parseOpenAgent,
  parsePage,
  parseQuery,
  toSearchString,
  type ListingQuery,
  type RowLoad,
} from "./policyListing";
import type { AgentPolicy } from "./types";

/** How many agents' policies are fetched at once. */
const LOAD_CONCURRENCY = 6;

const BUDGET_STEPS: readonly HowItWorksStep[] = [
  {
    title: "A daily budget",
    text: "The most an agent can spend in a day. Requests past it are blocked.",
    Art: DailyBudgetArt,
  },
  {
    title: "A per-payment cap",
    text: "No single payment can go above this amount, whatever is left today.",
    Art: PaymentCapArt,
  },
  {
    title: "A review threshold",
    text: "Payments above it pause until a person approves or rejects them.",
    Art: ReviewThresholdArt,
  },
];

export function PoliciesPage({
  workspaceId = "ws_demo",
  role = "owner",
}: {
  workspaceId?: string;
  role?: SessionRole;
}) {
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  const live = api.isConfigured();
  const canWrite = can(role, WorkspacePermissions.POLICIES_WRITE);
  const searchParams = useSearchParams();

  const [policies, setPolicies] = useState<AgentPolicy[]>(live ? [] : INITIAL_POLICIES);
  /** Per-agent load state. An agent with no entry has finished loading. */
  const [rowLoad, setRowLoad] = useState<RowLoad>({});
  /** Last known API rules per agent, used to preserve allowlists on publish. */
  const [apiRulesByAgent, setApiRulesByAgent] = useState<Record<string, ApiPolicyRules>>({});
  const [loading, setLoading] = useState(live);
  const [editing, setEditing] = useState(false);
  // A failed agent-list load must not render as "No policies yet": the real state is unknown.
  const [loadFailure, setLoadFailure] = useState<ApiFailure | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  /** True once the current load run has started fetching policies; reset when a run starts. */
  const [runFetched, setRunFetched] = useState(false);

  const [query, setQuery] = useState<ListingQuery>(() => parseQuery(searchParams));
  const [openId, setOpenId] = useState<string | null>(() => parseOpenAgent(searchParams));
  const [page, setPage] = useState(() => parsePage(searchParams));
  /** The row last acted on. If sorting moves it, we follow it onto the page that still shows it. */
  const [keptId, setKeptId] = useState<string | null>(openId);

  const agentsRef = useRef(new Map<string, ApiAgent>());
  const triggerRef = useRef<HTMLElement | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  /** Bumped when a load run starts and in the effect cleanup (not on natural completion), so retries from an older fleet can tell they are stale. */
  const runRef = useRef(0);

  /** Fetches one agent's policies and merges the result into state. Never throws. */
  const loadAgentPolicy = useCallback(
    async (agent: ApiAgent, isCancelled: () => boolean) => {
      if (isCancelled()) return;
      setRowLoad((current) => ({ ...current, [agent.id]: { kind: "loading" } }));
      try {
        const rows = await api.listPolicies(agent.id);
        if (isCancelled()) return;
        const mapped = mapAgentPolicies(agent, rows) ?? emptyAgentPolicy(agent);
        setPolicies((current) => current.map((p) => (p.agentId === agent.id ? mapped : p)));
        const active = rows.find((row) => row.status === "ACTIVE") ?? rows[0];
        if (active) setApiRulesByAgent((current) => ({ ...current, [agent.id]: active.rules }));
        setRowLoad((current) => {
          const next = { ...current };
          delete next[agent.id];
          return next;
        });
      } catch (error) {
        if (isCancelled()) return;
        setRowLoad((current) => ({
          ...current,
          [agent.id]: {
            kind: "failed",
            failure: describeApiError(error, { mode: "loading", subject: "spending rules" }),
          },
        }));
      }
    },
    [api],
  );

  const openPolicy = openId ? (policies.find((policy) => policy.agentId === openId) ?? null) : null;
  const { modal, closedFeedback, resetFeedback } = usePolicyModalHost({
    workspaceId,
    role,
    policy: openPolicy,
    state: openPolicy ? rowLoad[openPolicy.agentId] : undefined,
    basedOn: openPolicy ? apiRulesByAgent[openPolicy.agentId] : null,
    editing,
    onEditingChange: setEditing,
    onClose: () => closeDrawer(),
    onPublished: (agentId, version, apiRules) => {
      setPolicies((current) => withPublishedVersion(current, agentId, version));
      if (apiRules) setApiRulesByAgent((current) => ({ ...current, [agentId]: apiRules }));
    },
    onRetry: (agentId) => retryRow(agentId),
  });

  useEffect(() => {
    if (!live) return;
    runRef.current += 1;
    let cancelled = false;
    const isCancelled = () => cancelled;
    (async () => {
      setLoading(true);
      setRunFetched(false);
      try {
        await api.bootstrapDemo();
        const agents = await api.listAgents();
        if (cancelled) return;
        agentsRef.current = new Map(agents.map((agent) => [agent.id, agent]));
        // Rows appear immediately as placeholders; policies stream in below.
        setPolicies(agents.map(emptyAgentPolicy));
        setApiRulesByAgent({});
        setRowLoad(Object.fromEntries(agents.map((agent) => [agent.id, { kind: "loading" as const }])));
        resetFeedback();
        setLoadFailure(null);
        setLoading(false);
        setRunFetched(agents.length > 0);
        await mapWithConcurrency(agents, LOAD_CONCURRENCY, (agent) => loadAgentPolicy(agent, isCancelled));
      } catch (error) {
        if (!cancelled) {
          setPolicies([]);
          setRowLoad({});
          setLoadFailure(describeApiError(error, { mode: "loading", subject: "spending rules" }));
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
      runRef.current += 1;
    };
  }, [api, live, reloadKey, loadAgentPolicy, resetFeedback]);

  // Mirror the query, page and open agent into the URL so a view survives refresh and can be shared.
  useEffect(() => {
    const qs = toSearchString(query, openId, page);
    const path = window.location.pathname;
    try {
      window.history.replaceState(null, "", qs ? `${path}?${qs}` : path);
    } catch {
      // URL mirroring is a convenience, losing it must not break the page.
    }
  }, [query, openId, page]);

  // Give focus back to the row that opened the drawer once it has closed. A filter can remove that
  // row (it no longer needs attention), in which case the list takes focus.
  useEffect(() => {
    const trigger = triggerRef.current;
    if (openId !== null || !trigger) return;
    if (trigger.isConnected) trigger.focus();
    else listRef.current?.focus();
  }, [openId]);

  const updateQuery = (patch: Partial<ListingQuery>) => {
    setQuery((current) => ({ ...current, ...patch }));
    setPage(1);
    setKeptId(null);
  };
  /** Resets search and filters but keeps the chosen sort: sorting is a preference, not a filter. */
  const clearFilters = () => {
    setQuery((current) => ({ ...DEFAULT_QUERY, sort: current.sort }));
    setPage(1);
    setKeptId(null);
  };

  const matches = useMemo(() => listPolicies(policies, query, rowLoad), [policies, query, rowLoad]);
  // Prefer the page that still shows a row someone just acted on; otherwise clamp into range.
  const targetPage = (() => {
    const clamped = paginate(matches, page, PAGE_SIZE).page;
    if (!keptId || !matches.some((policy) => policy.agentId === keptId)) return clamped;
    const keepPage = pageForAgent(matches, keptId);
    const onPage = paginate(matches, clamped, PAGE_SIZE).items.some((policy) => policy.agentId === keptId);
    return onPage ? clamped : keepPage;
  })();
  if (!loading && policies.length > 0 && targetPage !== page) setPage(targetPage);
  const paged = paginate(matches, targetPage, PAGE_SIZE);
  const visible = paged.items;
  const narrowed = isNarrowed(query);

  /** The controls sit below the list, so a new page is brought into view and takes focus. */
  const goToPage = (next: number) => {
    setKeptId(null);
    setPage(next);
    listRef.current?.focus({ preventScroll: true });
    listRef.current?.scrollIntoView({ block: "start" });
  };

  const counts = useMemo(
    () =>
      policies.reduce<Record<AgentPolicy["agentStatus"], number>>(
        (acc, policy) => {
          acc[policy.agentStatus] += 1;
          return acc;
        },
        { ACTIVE: 0, PAUSED: 0, REVOKED: 0 },
      ),
    [policies],
  );
  const attentionCount = useMemo(
    () => policies.filter((policy) => needsAttention(policy, rowLoad)).length,
    [policies, rowLoad],
  );

  const openDrawer = (policy: AgentPolicy, trigger: HTMLElement, options?: { edit: boolean }) => {
    triggerRef.current = trigger;
    setKeptId(policy.agentId);
    setEditing(Boolean(options?.edit));
    setOpenId(policy.agentId);
  };

  const closeDrawer = () => {
    setEditing(false);
    setOpenId(null);
  };

  const retryRow = (agentId: string) => {
    setKeptId(agentId);
    const agent = agentsRef.current.get(agentId);
    const gen = runRef.current;
    if (agent) void loadAgentPolicy(agent, () => runRef.current !== gen);
  };

  /** Deep links from Agents “Set spending rules” open straight into the first-rules form once. */
  const deepLinkEditDone = useRef(false);
  useEffect(() => {
    if (deepLinkEditDone.current || !openId || !canWrite || editing || loading) return;
    const policy = policies.find((row) => row.agentId === openId);
    if (!policy) return;
    if (rowLoad[openId]?.kind === "loading") return;
    deepLinkEditDone.current = true;
    if (!hasPolicy(policy) && policy.agentStatus !== "REVOKED") setEditing(true);
  }, [openId, canWrite, editing, loading, policies, rowLoad]);

  const stillLoading = Object.values(rowLoad).filter((state) => state.kind === "loading").length;
  const failedCount = Object.values(rowLoad).filter((state) => state.kind === "failed").length;
  // Announced once, when the run's fetching has finished (not per agent).
  const loadedMessage =
    runFetched && !loading && stillLoading === 0
      ? failedCount > 0
        ? `Budgets loaded. ${failedCount} couldn't load.`
        : "Budgets loaded."
      : null;

  return (
    <section className="space-y-5">
      <PageHeader
        compact
        title="Budgets"
        description={
          <>
            Scan each agent&rsquo;s daily budget, per-payment cap and review threshold in one grid. Each change
            is saved as a new <Term id="policy-version">policy version</Term>.
          </>
        }
        eyebrow={
          <StatusBadge tone={live ? "success" : "neutral"}>
            {live ? "Live API" : "Demo data · changes are not saved"}
          </StatusBadge>
        }
        next={
          !loading && attentionCount > 0 && !query.attention ? (
            <>
              {attentionCount === 1
                ? "1 agent needs spending rules or is paused."
                : `${attentionCount} agents need spending rules or are paused.`}{" "}
              <button
                type="button"
                className="font-semibold text-brand-indigo underline decoration-brand-indigo/30 underline-offset-2 hover:decoration-brand-indigo"
                onClick={() => updateQuery({ attention: true })}
              >
                Show them
              </button>
            </>
          ) : null
        }
      />

      {/* Always mounted so messages are announced. */}
      <div className="space-y-3" aria-live="polite">
        {!canWrite ? (
          <Notice tone="warning">
            Your current demo role can view budgets but cannot change them. Switch to Owner or
            Finance admin. The API still rejects unauthorized writes.
          </Notice>
        ) : null}
        {loading ? <p className="sr-only">Loading agents…</p> : null}
        {loadedMessage ? <p className="sr-only">{loadedMessage}</p> : null}
        {closedFeedback ? <Notice tone={closedFeedback.tone}>{closedFeedback.text}</Notice> : null}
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
      </div>

      {policies.length > 0 ? (
        <PolicyToolbar
          query={query}
          onChange={updateQuery}
          counts={counts}
          total={policies.length}
          attentionCount={attentionCount}
          narrowed={narrowed}
          onClear={clearFilters}
        />
      ) : null}

      {/* Not a live region: it changes once per agent and must not be announced each time. */}
      {!loading && stillLoading > 0 ? (
        <p className="-mt-2 text-sm text-brand-muted">Loading budgets… {stillLoading} left.</p>
      ) : null}

      {/* Takes focus when the row that opened the modal is no longer listed, even if the list is empty. */}
      <div ref={listRef} tabIndex={-1} className="scroll-mt-40 outline-none md:scroll-mt-24">
        {loading ? (
          <PolicyTableSkeleton />
        ) : loadFailure && policies.length === 0 ? null : policies.length === 0 ? (
          <div className="grid gap-4">
            <EmptyState
              art={<WalletArt className="w-36" />}
              title="No agents yet"
              description="Budgets belong to an agent. Create one first, then set its daily budget and review threshold here."
              action={<ButtonLink href="/agents">Go to agents</ButtonLink>}
            />
            <HowItWorksStrip label="How budgets work" steps={BUDGET_STEPS} />
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            art={<NoMatchArt className="w-32" />}
            title="No agents match"
            description="Nothing matches these filters. Try another status or search, or clear them."
            action={
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <>
            <p role="status" className="sr-only">
              Showing {rangeLabel(paged)} of {paged.total} agents
            </p>
            <PolicyTable
              policies={visible}
              load={rowLoad}
              canWrite={canWrite}
              onOpen={openDrawer}
              onRetry={retryRow}
            />
          </>
        )}
      </div>

      {paged.pageCount > 1 && !loading ? (
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:flex-wrap sm:justify-between">
          <p className="text-sm text-brand-muted tabular-nums">
            Showing {rangeLabel(paged)} of {paged.total} {paged.total === 1 ? "agent" : "agents"}
            {narrowed ? " matching filters" : ""}
          </p>
          <Pagination page={paged.page} pageCount={paged.pageCount} onChange={goToPage} label="Budgets pages" />
        </div>
      ) : null}

      {modal}
    </section>
  );
}
