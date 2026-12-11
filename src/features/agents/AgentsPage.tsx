"use client";

import { useSearchParams } from "next/navigation";
import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Button, ButtonLink } from "@/components/ui";
import { EmptyState } from "@/components/ui/EmptyState";
import { ListHeader } from "@/components/ui/ListRow";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { paginate, rangeLabel } from "@/components/ui/paginationModel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Term } from "@/components/ui/Term";
import { currentDemoApprovals, demoApprovalsKey, readSavedDemoApprovals } from "@/features/approvals/demoApprovalStore";
import { activeAgentIncident, activeWorkspaceIncident } from "@/features/incidents/incidentRules";
import { reloadIncidents, useIncidentsSnapshot } from "@/features/incidents/incidentsStore";
import { buildAgentPolicy } from "@/features/policies/buildAgentPolicy";
import { mapAgentPolicies } from "@/features/policies/mapApiPolicy";
import { INITIAL_POLICIES } from "@/features/policies/mockPolicies";
import { usePolicyModalHost } from "@/features/policies/PolicyModalHost";
import { withPublishedVersion } from "@/features/policies/policyDraft";
import type { RowState } from "@/features/policies/policyListing";
import type { AgentPolicy } from "@/features/policies/types";
import { mapApiTransactions } from "@/features/transactions/mapTransactions";
import { DEMO_DAY, INITIAL_TRANSACTIONS } from "@/features/transactions/mockTransactions";
import { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import type { ApiAgent, ApiPolicyRules } from "@/lib/api/types";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { mapWithConcurrency } from "@/lib/concurrency";
import { AgentAction, AgentIcons } from "./AgentAction";
import { CreateAgentArt, NoMatchArt } from "./AgentArt";
import { AGENT_GRID, AgentRow } from "./AgentRow";
import { AgentTile } from "./AgentTile";
import { AgentToolbar } from "./AgentToolbar";
import { AttentionSpotlight, scrollToAttention } from "./AttentionSpotlight";
import { attentionFor } from "./agentAttention";
import { DEFAULT_QUERY, PAGE_SIZE, holdOrder, isNarrowed, listAgents, networksOf, staleNetwork, type ListingQuery } from "./agentListing";
import { rulesHref } from "./agentItem";
import { shortIds } from "./agentLook";
import { validateAgentName } from "./agentName";
import { needsRules, rulesStateFrom, type RulesById } from "./agentRules";
import { summaryFor } from "./agentSummary";
import { HowItWorks } from "./HowItWorks";
import { listingFromSearch, listingSearch } from "./listingUrl";
import { mapApiAgent } from "./mapApiAgent";
import { INITIAL_AGENTS } from "./mockAgents";
import {
  NEW_AGENT_NETWORK,
  NEW_AGENT_WALLET,
  NEW_AGENT_WALLET_CUSTODY,
  NEW_AGENT_WALLET_PROVIDER,
  NewAgentPanel,
} from "./NewAgentPanel";
import { NewAgentModal } from "./NewAgentModal";
import { pendingFor, readyPending, type PendingState } from "./pendingApprovals";
import type { SpendState } from "./spendToday";
import type { Agent, AgentStatus } from "./types";
import { useAgentLifecycle } from "./useAgentLifecycle";
import { useAgentView } from "./useAgentView";
import { rememberListing } from "./useListingHref";

/** How many agents' spending rules are fetched at once. */
const RULES_CONCURRENCY = 6;

/** How long a freshly created agent's row keeps its highlight ring. */
const NEW_AGENT_CUE_MS = 4200;

/** Success rules feedback is confirmation, not state: let it fade like lifecycle notices. */
const RULES_SUCCESS_DISMISS_MS = 6000;

const HEADINGS = ["Agent", "Status", "Spending rules", "Last changed"] as const;

/** As many columns as fit, so cards stay readable whether the side rail is open or closed. */
const CARD_GRID = "grid grid-cols-[repeat(auto-fill,minmax(min(100%,17.5rem),1fr))] gap-3";

const DEMO_SPEND: SpendState = { kind: "ready", transactions: INITIAL_TRANSACTIONS, day: DEMO_DAY };

/** Saved demo rows are read when the page is shown; nothing else changes them while it is open. */
const neverChanges = () => () => {};

const DEMO_RULES: RulesById = Object.fromEntries(
  INITIAL_AGENTS.map((agent) => [
    agent.id,
    rulesStateFrom(INITIAL_POLICIES.find((policy) => policy.agentId === agent.id) ?? null),
  ]),
);

const DEMO_POLICIES: Record<string, AgentPolicy> = Object.fromEntries(
  INITIAL_POLICIES.map((policy) => [policy.agentId, policy]),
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
    <li className="glass-thin overflow-hidden rounded-[1.35rem]" aria-hidden="true">
      <div className="motion-safe:animate-pulse">
        <div className="flex items-center gap-3 bg-brand-indigo/5 px-4 py-2">
          <div className="size-13 rounded-2xl bg-brand-indigo/10" />
          <div className="h-4 w-32 rounded bg-brand-indigo/10" />
        </div>
        <div className="space-y-2.5 px-4 pt-3 pb-2.5">
          <div className="h-7 w-40 rounded bg-brand-indigo/10" />
          <div className="h-2 rounded-full bg-brand-indigo/10" />
          <div className="h-9 rounded-lg bg-brand-indigo/10" />
          <div className="h-11 w-24 rounded-xl bg-brand-indigo/10" />
        </div>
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
  const canReadApprovals = can(role, WorkspacePermissions.APPROVALS_READ);
  const canDecide = can(role, WorkspacePermissions.APPROVALS_DECIDE);
  const [view, setView] = useAgentView();

  const [agents, setAgents] = useState<Agent[]>(live ? [] : INITIAL_AGENTS);
  const [rules, setRules] = useState<RulesById>(live || !canReadRules ? {} : DEMO_RULES);
  /** Full version history per agent, so the rules modal shows who published what and when. */
  const [policyByAgent, setPolicyByAgent] = useState<Record<string, AgentPolicy>>(
    live || !canReadRules ? {} : DEMO_POLICIES,
  );
  /** Last API rules per agent, so a publish from here keeps the allowlists the summary does not show. */
  const [apiRulesByAgent, setApiRulesByAgent] = useState<Record<string, ApiPolicyRules>>({});
  const [rulesModalAgentId, setRulesModalAgentId] = useState<string | null>(null);
  const [rulesEditing, setRulesEditing] = useState(false);
  /** True while the open rules modal is the post-create first-budget step. */
  const [firstRulesOpen, setFirstRulesOpen] = useState(false);
  /** Soft nudge when first-rules modal was dismissed without publishing. */
  const [skippedFirstRulesId, setSkippedFirstRulesId] = useState<string | null>(null);
  const rulesTriggerRef = useRef<HTMLElement | null>(null);
  const [loading, setLoading] = useState(live);
  const [spend, setSpend] = useState<SpendState | undefined>(
    !canReadPayments ? undefined : live ? { kind: "loading" } : DEMO_SPEND,
  );
  const [liveWaiting, setLiveWaiting] = useState<PendingState>({ kind: "loading" });
  const savedDemo = useSyncExternalStore(
    neverChanges,
    () => readSavedDemoApprovals(demoApprovalsKey(workspaceId)),
    () => null,
  );
  const demoWaiting = useMemo<PendingState>(
    () => readyPending(currentDemoApprovals(savedDemo)),
    [savedDemo],
  );
  /** Follows the role as it is now: a switch must neither keep the old counts nor leave new ones missing. */
  const approvalsWaiting = !canReadApprovals ? undefined : live ? liveWaiting : demoWaiting;
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  // The address carries search, filters, sort and page, so coming back shows the same view.
  const searchParams = useSearchParams();
  const [opened] = useState(() => listingFromSearch(searchParams.toString()));
  const [query, setQuery] = useState<ListingQuery>(opened.query);
  // Any change to the query starts again from the first page.
  const [page, setPage] = useState(opened.page);
  const listRef = useRef<HTMLDivElement>(null);
  const [justCreatedId, setJustCreatedId] = useState<string | null>(null);
  /** The new agent leads the list until it is searched, filtered or sorted. */
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  /** Bumped once all rules have loaded, so the list is ordered again with the full picture. */
  const [orderStamp, setOrderStamp] = useState(0);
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
  const { incidents, load: incidentsLoad } = useIncidentsSnapshot();

  /** Re-reads the rows without reloading their rules; another tab may have changed a status. */
  const refreshAgents = useCallback(async () => {
    try {
      const rows = await api.listAgents();
      setAgents(rows.map(mapApiAgent));
    } catch {
      // A refresh that fails leaves the list already on screen untouched.
    }
  }, [api]);

  const lifecycle = useAgentLifecycle({
    api,
    live,
    onUpdated: (next) => setAgents((current) => current.map((item) => (item.id === next.id ? next : item))),
    onRefused: refreshAgents,
  });

  /** Fetches one agent's rules and merges the answer into state. Never throws. */
  const loadRules = useCallback(
    async (agent: ApiAgent, isStale: () => boolean) => {
      if (isStale()) return;
      setRules((current) => ({ ...current, [agent.id]: { kind: "loading" } }));
      try {
        const rows = await api.listPolicies(agent.id);
        if (isStale()) return;
        const mapped = mapAgentPolicies(agent, rows);
        setRules((current) => ({ ...current, [agent.id]: rulesStateFrom(mapped) }));
        if (mapped) setPolicyByAgent((current) => ({ ...current, [agent.id]: mapped }));
        const active = rows.find((row) => row.status === "ACTIVE") ?? rows[0];
        if (active) setApiRulesByAgent((current) => ({ ...current, [agent.id]: active.rules }));
      } catch (error) {
        if (isStale()) return;
        const failure = describeApiError(error, { mode: "loading", subject: "spending rules" });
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

  /** Fetches what is waiting for a person. Never throws, and never holds up the list. */
  const loadWaiting = useCallback(
    async (isStale: () => boolean) => {
      if (isStale()) return;
      setLiveWaiting({ kind: "loading" });
      try {
        const rows = await api.listApprovals("PENDING");
        if (!isStale()) setLiveWaiting(readyPending(rows));
      } catch {
        if (!isStale()) setLiveWaiting({ kind: "failed" });
      }
    },
    [api],
  );

  const rulesAgent = rulesModalAgentId ? agents.find((agent) => agent.id === rulesModalAgentId) : undefined;
  const rulesAgentState = rulesAgent ? rules[rulesAgent.id] : undefined;
  const loadedPolicy = rulesAgent ? policyByAgent[rulesAgent.id] : undefined;
  // A reload keeps the modal open on its loading notice instead of closing it under the person.
  const rulesPolicy = !rulesAgent
    ? null
    : loadedPolicy && rulesAgentState
      ? { ...loadedPolicy, agentName: rulesAgent.name, agentStatus: rulesAgent.status }
      : buildAgentPolicy(rulesAgent, rulesAgentState?.kind === "loading" ? { kind: "none" } : rulesAgentState);
  const rulesRowState: RowState | undefined =
    rulesAgentState?.kind === "loading" || rulesAgentState?.kind === "failed" ? rulesAgentState : undefined;
  const {
    modal: rulesModal,
    closedFeedback: rulesFeedback,
    resetFeedback: resetRulesFeedback,
  } = usePolicyModalHost({
    workspaceId,
    role,
    policy: rulesPolicy,
    state: rulesRowState,
    basedOn: rulesAgent ? apiRulesByAgent[rulesAgent.id] : null,
    editing: rulesEditing,
    firstRules: firstRulesOpen,
    onEditingChange: setRulesEditing,
    onClose: () => closeRules(),
    onPublished: (agentId, version, apiRules) => {
      const owner = agents.find((agent) => agent.id === agentId);
      setPolicyByAgent((current) => {
        const previous = current[agentId] ?? (owner ? buildAgentPolicy(owner, { kind: "none" }) : null);
        return previous ? { ...current, [agentId]: withPublishedVersion([previous], agentId, version)[0] } : current;
      });
      setRules((current) => ({
        ...current,
        [agentId]: { kind: "set", version: version.version, rules: version.rules },
      }));
      if (apiRules) setApiRulesByAgent((current) => ({ ...current, [agentId]: apiRules }));
      setFirstRulesOpen(false);
      setSkippedFirstRulesId((current) => (current === agentId ? null : current));
    },
    onRetry: (agentId) => retryRules(agentId),
  });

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
        setPolicyByAgent({});
        setApiRulesByAgent({});
        resetRulesFeedback();
        if (canReadPayments) void loadSpend(rows, isStale);
        if (canReadApprovals) void loadWaiting(isStale);
        await mapWithConcurrency(wanted, RULES_CONCURRENCY, (row) => loadRules(row, isStale));
        if (!cancelled) setOrderStamp((stamp) => stamp + 1);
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
  }, [
    api,
    live,
    reloadKey,
    canReadRules,
    canReadPayments,
    canReadApprovals,
    loadRules,
    loadSpend,
    loadWaiting,
    resetRulesFeedback,
  ]);

  useEffect(() => {
    if (!live) return;
    const refresh = () => void refreshAgents();
    const onVisibility = () => {
      if (document.visibilityState === "visible") refresh();
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [live, refreshAgents]);

  // Give focus back to what opened the modal; if it has gone (the post-create notice), the list takes it.
  useEffect(() => {
    const trigger = rulesTriggerRef.current;
    if (rulesModalAgentId !== null || !trigger) return;
    rulesTriggerRef.current = null;
    if (trigger.isConnected) trigger.focus();
    else listRef.current?.focus({ preventScroll: true });
  }, [rulesModalAgentId]);

  useEffect(() => {
    if (!justCreatedId) return;
    const timer = setTimeout(() => setJustCreatedId(null), NEW_AGENT_CUE_MS);
    return () => clearTimeout(timer);
  }, [justCreatedId]);

  useEffect(() => {
    if (rulesFeedback?.tone !== "success") return;
    const timer = setTimeout(() => resetRulesFeedback(), RULES_SUCCESS_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [rulesFeedback, resetRulesFeedback]);

  // State leads and the address follows. Depending on searchParams also repairs the address after
  // a link back to plain /agents lands on a page that is already showing something else.
  useEffect(() => {
    if (window.location.pathname !== "/agents") return;
    const search = listingSearch(query, page);
    if (window.location.search !== search) window.history.replaceState(null, "", `/agents${search}`);
    rememberListing(search);
  }, [query, page, searchParams]);

  const retryRules = (agentId: string) => {
    const row = agentRowsRef.current.get(agentId);
    const run = runRef.current;
    if (row) void loadRules(row, () => runRef.current !== run);
  };

  const openRules = (
    agentId: string,
    trigger: HTMLElement,
    options?: { edit?: boolean; firstRules?: boolean },
  ) => {
    rulesTriggerRef.current = trigger;
    lifecycle.clearFeedback();
    // Drop a prior agent's closed publish notice so it cannot resurface after this modal closes.
    resetRulesFeedback();
    setSkippedFirstRulesId((current) => (current === agentId ? null : current));
    setFirstRulesOpen(Boolean(options?.firstRules));
    setRulesEditing(Boolean(options?.edit ?? options?.firstRules));
    setRulesModalAgentId(agentId);
  };

  const closeRules = () => {
    const closingId = rulesModalAgentId;
    const wasFirst = firstRulesOpen;
    const stillMissing = closingId ? rules[closingId]?.kind === "none" : false;
    setRulesEditing(false);
    setRulesModalAgentId(null);
    setFirstRulesOpen(false);
    if (wasFirst && closingId && stillMissing && canWriteRules) {
      setSkippedFirstRulesId(closingId);
    }
  };

  const retrySpend = () => {
    const run = runRef.current;
    void loadSpend([...agentRowsRef.current.values()], () => runRef.current !== run);
  };

  const retryWaiting = () => {
    const run = runRef.current;
    void loadWaiting(() => runRef.current !== run);
  };

  const updateQuery = (patch: Partial<ListingQuery>) => {
    setPinnedId(null);
    setQuery((current) => ({ ...current, ...patch }));
    setPage(1);
  };
  /** Resets search and filters but keeps the chosen sort: sorting is a preference, not a filter. */
  const clearFilters = () => {
    setPinnedId(null);
    setQuery((current) => ({ ...DEFAULT_QUERY, sort: current.sort }));
    setPage(1);
  };

  const frozenIds = useMemo(
    () =>
      new Set(agents.filter((agent) => activeAgentIncident(incidents, agent.id) !== null).map((agent) => agent.id)),
    [agents, incidents],
  );
  const repeatedNames = useMemo(() => shortIds(agents), [agents]);
  const attentionContext = useMemo(
    () => ({ waiting: approvalsWaiting, spend }),
    [approvalsWaiting, spend],
  );
  // The order is worked out again only for these reasons, so pausing a card does not move it.
  const orderKey = JSON.stringify([
    query,
    orderStamp,
    incidentsLoad.status === "ready",
    agents.map((agent) => agent.id),
    approvalsWaiting?.kind,
    spend?.kind,
  ]);
  const [order, setOrder] = useState<{ key: string; ids: string[] }>({ key: "", ids: [] });
  if (order.key !== orderKey) {
    const all = listAgents(agents, { ...DEFAULT_QUERY, sort: query.sort }, rules, frozenIds, attentionContext);
    setOrder({ key: orderKey, ids: all.map((agent) => agent.id) });
  }
  const networks = useMemo(() => networksOf(agents), [agents]);
  const unknownNetwork = !loading && agents.length > 0 && staleNetwork(query.network, networks);
  if (unknownNetwork) setQuery((current) => ({ ...current, network: "ALL" }));
  const matches = holdOrder(listAgents(agents, query, rules, frozenIds, attentionContext), order.ids, pinnedId);
  const paged = paginate(matches, page, PAGE_SIZE);
  // The "needs rules" filter cannot be judged until every agent's rules have answered.
  const awaitingRules = query.needsRules && Object.values(rules).some((state) => state.kind === "loading");
  // A shorter list can leave the chosen page past the end; remember the page that is really shown.
  // Not while data is missing, or a page restored from the address would be thrown away.
  if (!loading && agents.length > 0 && !awaitingRules && !unknownNetwork && paged.page !== page) setPage(paged.page);
  const visible = paged.items;
  const narrowed = isNarrowed(query);
  const missingRules = agents.filter((agent) => needsRules(agent, rules)).length;

  const counts = agents.reduce(
    (acc, agent) => {
      acc[agent.status] += 1;
      return acc;
    },
    { ACTIVE: 0, PAUSED: 0, REVOKED: 0 } as Record<AgentStatus, number>,
  );
  const summary = loading
    ? null
    : summaryFor({
        agents,
        rules,
        frozen: frozenIds,
        freezeUnknown: incidentsLoad.status === "failed",
        stopped: activeWorkspaceIncident(incidents) !== null,
        waiting: approvalsWaiting,
      });
  const attention = useMemo(
    () =>
      loading
        ? []
        : attentionFor(agents, {
            frozen: frozenIds,
            rules,
            waiting: approvalsWaiting,
            spend,
          }),
    [loading, agents, frozenIds, rules, approvalsWaiting, spend],
  );

  // With no agents the form is the whole point of the page, so it opens by itself and cannot be dismissed.
  const emptyFleet = !loading && !loadFailure && agents.length === 0;
  const inlineCreate = canWrite && emptyFleet;
  const modalCreate = canWrite && creating && !emptyFleet;
  const closeForm = () => {
    setCreating(false);
    setName("");
    setNameError(null);
    setCreateError(null);
    newButtonRef.current?.focus();
  };

  /** After creating, pin the agent and chain into first-rules when the role can write policies. */
  const finishCreate = (created: Agent) => {
    resetRulesFeedback();
    setSkippedFirstRulesId(null);
    setAgents((current) => [created, ...current]);
    setRules((current) => (canReadRules ? { ...current, [created.id]: { kind: "none" } } : current));
    setCreating(false);
    setName("");
    setQuery(DEFAULT_QUERY);
    setPage(1);
    setJustCreatedId(created.id);
    setPinnedId(created.id);
    if (canWriteRules) {
      setAnnouncement(`${created.name} created. Set its first spending rules.`);
      // Wait for the create dialog to unmount before opening first-rules (one modal at a time).
      window.setTimeout(() => {
        const trigger = newButtonRef.current ?? listRef.current;
        if (trigger) openRules(created.id, trigger, { edit: true, firstRules: true });
      }, 0);
    } else {
      setAnnouncement(`${created.name} created.`);
    }
  };

  const onCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    lifecycle.clearFeedback();
    resetRulesFeedback();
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

  /** The controls sit below the list, so a new page is brought into view and takes focus. */
  const goToPage = (next: number) => {
    setPage(next);
    listRef.current?.focus({ preventScroll: true });
    listRef.current?.scrollIntoView({ block: "start" });
  };

  const showGuide = emptyFleet || guideOpen;
  const hasList = agents.length > 0;

  /** The same facts and actions, whichever layout draws them. */
  const itemProps = (agent: Agent) => ({
    agent,
    spend,
    onRetrySpend: retrySpend,
    rules: rules[agent.id],
    frozen: frozenIds.has(agent.id),
    busy: lifecycle.busyId === agent.id,
    canLifecycle,
    canWriteRules,
    saved: live || INITIAL_AGENTS.some((seed) => seed.id === agent.id),
    highlight: justCreatedId === agent.id,
    canDecide,
    arrived: pinnedId === agent.id,
    shortId: repeatedNames.get(agent.id),
    waiting: pendingFor(approvalsWaiting, agent.id),
    pending: approvalsWaiting,
    onSetStatus: (status: AgentStatus) => {
      resetRulesFeedback();
      void lifecycle.setStatus(agent, status);
    },
    onRetryRules: () => retryRules(agent.id),
    onOpenRules: canReadRules ? openRules : undefined,
  });

  const createdAgent = justCreatedId ? agents.find((agent) => agent.id === justCreatedId) : undefined;
  const skippedFirstRulesAgent = skippedFirstRulesId
    ? agents.find((agent) => agent.id === skippedFirstRulesId)
    : undefined;
  /** Sticky create notice only when the role cannot write rules (writers get the chained modal). */
  const showCreateRulesNotice =
    Boolean(createdAgent) && !canWriteRules && !firstRulesOpen && rulesModalAgentId !== createdAgent?.id;
  const onNameEdit = (value: string) => {
    setName(value);
    // Typing means the earlier failure no longer describes what is in the field.
    setCreateError(null);
    setNameError(null);
  };
  const createFields = {
    name,
    onNameChange: onNameEdit,
    onSubmit: onCreate,
    creating: creatingBusy,
    disabled: loading,
    existingNames: agents.map((agent) => agent.name),
    fieldError: nameError,
    submitError: createError,
  };

  return (
    <section className="space-y-5">
      <PageHeader
        compact
        title="Agents"
        description={
          <>
            An <Term id="agent" /> can ask to pay only while active, and only inside its spending rules.
          </>
        }
        next={
          summary ? (
            <>
              <strong className="font-semibold">{summary.headline}</strong> {summary.detail}
              {summary.attentionHint && attention.length > 0 ? (
                <>
                  {" "}
                  <button
                    type="button"
                    onClick={scrollToAttention}
                    className="font-semibold text-brand-indigo underline underline-offset-4"
                  >
                    Show who
                  </button>
                </>
              ) : null}
            </>
          ) : undefined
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
                variant="primary"
                onClick={() => setCreating(true)}
              >
                <AgentAction icon={AgentIcons.add} label="New agent" />
              </Button>
            ) : null}
          </>
        }
      />

      <p role="status" className="sr-only">
        {announcement}
      </p>

      {showGuide ? <HowItWorks id="how-agents-work" /> : null}

      {inlineCreate ? <NewAgentPanel {...createFields} autoFocus={false} /> : null}
      {modalCreate ? <NewAgentModal {...createFields} onClose={closeForm} /> : null}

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

      {incidentsLoad.status === "failed" ? (
        <Notice tone="warning">
          <p>Couldn&apos;t check whether any agent is frozen. Frozen labels may be out of date.</p>
          <Button variant="secondary" className="mt-2" onClick={reloadIncidents}>
            Retry
          </Button>
        </Notice>
      ) : null}

      {approvalsWaiting?.kind === "failed" ? (
        <Notice tone="warning">
          <p>Couldn&apos;t load waiting approvals.</p>
          <Button variant="secondary" className="mt-2" onClick={retryWaiting}>
            Retry
          </Button>
        </Notice>
      ) : null}

      {hasList && attention.length > 0 ? (
        <AttentionSpotlight
          items={attention}
          canLifecycle={canLifecycle}
          canWriteRules={canWriteRules}
          canDecide={canDecide}
          busyId={lifecycle.busyId}
          onResume={(agentId: string) => {
            const target = agents.find((agent) => agent.id === agentId);
            if (target) void lifecycle.setStatus(target, "ACTIVE");
          }}
          onShowRest={() => {
            // Keep the full fleet visible; only reset filters and sort like the spotlight.
            updateQuery({ ...DEFAULT_QUERY, sort: "attention" });
            listRef.current?.scrollIntoView({ block: "start" });
          }}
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

      {(loading && !hasList) || (awaitingRules && visible.length === 0) ? (
        <div role="status" aria-live="polite">
          <span className="sr-only">Loading agents from API…</span>
          <ul className={view === "cards" ? CARD_GRID : "space-y-2"}>
            {[0, 1, 2].map((key) => (view === "cards" ? <CardSkeleton key={key} /> : <RowSkeleton key={key} />))}
          </ul>
        </div>
      ) : emptyFleet && !canWrite ? (
        <EmptyState art={<CreateAgentArt className="w-32" />} title="No agents yet" description="An owner has to create the first one." />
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
        <div ref={listRef} role="region" aria-label="Agent list" tabIndex={-1} className="scroll-mt-40 rounded-[1.35rem] md:scroll-mt-24">
          <p role="status" className="sr-only">
            Showing {rangeLabel(paged)} of {paged.total} agents
          </p>
          {view === "cards" ? (
            <ul className={CARD_GRID} aria-busy={loading}>
              {visible.map((agent) => (
                <AgentTile key={agent.id} {...itemProps(agent)} />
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

      {paged.pageCount > 1 && !loading ? (
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:flex-wrap sm:justify-between">
          <p className="text-sm text-brand-muted tabular-nums">
            Showing {rangeLabel(paged)} of {paged.total} agents
          </p>
          <Pagination page={paged.page} pageCount={paged.pageCount} onChange={goToPage} label="Agent pages" />
        </div>
      ) : null}

      {/* Pinned to the bottom so the result of a row action is seen wherever the list is scrolled. */}
      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-40 flex justify-center">
        {rulesFeedback ? (
          <Notice tone={rulesFeedback.tone} className="pointer-events-auto max-w-lg shadow-[var(--shadow-raise-2)]">
            {rulesFeedback.text}
          </Notice>
        ) : skippedFirstRulesAgent && rules[skippedFirstRulesAgent.id]?.kind === "none" ? (
          <Notice tone="warning" className="pointer-events-auto max-w-lg shadow-[var(--shadow-raise-2)]">
            <p>
              <strong className="font-semibold">{skippedFirstRulesAgent.name}</strong> has no budget yet — nothing it
              asks for can settle.
            </p>
            {canWriteRules ? (
              <Button
                variant="secondary"
                className="mt-2 !border-brand-indigo/30"
                onClick={(event) =>
                  openRules(skippedFirstRulesAgent.id, event.currentTarget, { edit: true, firstRules: true })
                }
              >
                <AgentAction icon={AgentIcons.rules} label="Rules" />
              </Button>
            ) : null}
          </Notice>
        ) : showCreateRulesNotice && createdAgent ? (
          <Notice tone="success" className="pointer-events-auto max-w-lg shadow-[var(--shadow-raise-2)]">
            <p>
              <strong className="font-semibold">{createdAgent.name}</strong> created
              {canWriteRules ? ". Next: set its spending rules." : "."}
            </p>
            {canWriteRules && rules[createdAgent.id] ? (
              <Button
                variant="secondary"
                className="mt-2 !border-brand-indigo/30"
                onClick={(event) =>
                  openRules(createdAgent.id, event.currentTarget, { edit: true, firstRules: true })
                }
              >
                <AgentAction icon={AgentIcons.rules} label="Rules" />
              </Button>
            ) : canWriteRules ? (
              <ButtonLink href={rulesHref(createdAgent.id)} variant="secondary" className="mt-2 !border-brand-indigo/30">
                <AgentAction icon={AgentIcons.rules} label="Rules" />
              </ButtonLink>
            ) : null}
          </Notice>
        ) : lifecycle.feedback ? (
          <Notice tone={lifecycle.feedback.tone} className="pointer-events-auto max-w-lg shadow-[var(--shadow-raise-2)]">
            {lifecycle.feedback.text}
          </Notice>
        ) : null}
      </div>

      {rulesModal}
    </section>
  );
}
