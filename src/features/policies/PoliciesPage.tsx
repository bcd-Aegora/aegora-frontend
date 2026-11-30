"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button, ButtonLink, EmptyState, Notice, PageHeader, StatusBadge, Term } from "@/components/ui";
import { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import type { ApiAgent, ApiPolicyRules } from "@/lib/api/types";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { mapWithConcurrency } from "@/lib/concurrency";
import { shortHash } from "@/lib/format";
import {
  DEFAULT_DISPLAY_LIMITS,
  defaultApiRules,
  displayRulesToApiRules,
  emptyAgentPolicy,
  mapAgentPolicies,
  mergeDisplayIntoApiRules,
} from "./mapApiPolicy";
import { INITIAL_POLICIES } from "./mockPolicies";
import { PolicyDrawer, type DrawerFeedback } from "./PolicyDrawer";
import { PolicyTable, PolicyTableSkeleton } from "./PolicyTable";
import { PolicyToolbar } from "./PolicyToolbar";
import {
  applyDraft,
  validate,
  withPublishedVersion,
  type Draft,
  type DraftErrors,
} from "./policyDraft";
import {
  DEFAULT_QUERY,
  PAGE_SIZE,
  isNarrowed,
  listPolicies,
  needsAttention,
  parseOpenAgent,
  parseQuery,
  toSearchString,
  visibleCount,
  type ListingQuery,
  type RowLoad,
} from "./policyListing";
import { publishWasRejected } from "./policyReview";
import type { AgentPolicy, PolicyVersion } from "./types";

/** How many agents' policies are fetched at once. */
const LOAD_CONCURRENCY = 6;

/** A message about one agent, so a late result never appears in another agent's panel. */
type Feedback = (NonNullable<DrawerFeedback> & { agentId: string }) | null;

const EMPTY_DRAFT: Draft = { dailyBudget: "", perTxMax: "", approvalThreshold: "" };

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
  /** Agents with a publish in flight. */
  const [busyIds, setBusyIds] = useState<readonly string[]>([]);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  /** What the form opened with, so closing can tell whether there is anything to lose. */
  const [baseline, setBaseline] = useState<Draft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<DraftErrors>({});
  const [feedback, setFeedback] = useState<Feedback>(null);
  // A failed agent-list load must not render as "No policies yet": the real state is unknown.
  const [loadFailure, setLoadFailure] = useState<ApiFailure | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  /** True once the current load run has started fetching policies; reset when a run starts. */
  const [runFetched, setRunFetched] = useState(false);

  const [query, setQuery] = useState<ListingQuery>(() => parseQuery(searchParams));
  const [openId, setOpenId] = useState<string | null>(() => parseOpenAgent(searchParams));
  // How many matching rows are on screen. Any change to the query starts again from one page.
  const [shown, setShown] = useState(PAGE_SIZE);
  /** The row last acted on. It stays on screen even if acting on it re-sorts it past the page. */
  const [keptId, setKeptId] = useState<string | null>(openId);

  const agentsRef = useRef(new Map<string, ApiAgent>());
  const triggerRef = useRef<HTMLElement | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  /** The open agent, readable by a publish that finishes after the drawer has changed. */
  const openIdRef = useRef(openId);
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
        setFeedback(null);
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
  }, [api, live, reloadKey, loadAgentPolicy]);

  // Mirror the query and open agent into the URL so a view survives refresh and can be shared.
  useEffect(() => {
    const qs = toSearchString(query, openId);
    const path = window.location.pathname;
    try {
      window.history.replaceState(null, "", qs ? `${path}?${qs}` : path);
    } catch {
      // URL mirroring is a convenience, losing it must not break the page.
    }
  }, [query, openId]);

  // Give focus back to the row that opened the drawer once it has closed. A filter can remove that
  // row (it no longer needs attention), in which case the list takes focus.
  useEffect(() => {
    openIdRef.current = openId;
    const trigger = triggerRef.current;
    if (openId !== null || !trigger) return;
    if (trigger.isConnected) trigger.focus();
    else listRef.current?.focus();
  }, [openId]);

  const updateQuery = (patch: Partial<ListingQuery>) => {
    setQuery((current) => ({ ...current, ...patch }));
    setShown(PAGE_SIZE);
    setKeptId(null);
  };
  /** Resets search and filters but keeps the chosen sort: sorting is a preference, not a filter. */
  const clearFilters = () => {
    setQuery((current) => ({ ...DEFAULT_QUERY, sort: current.sort }));
    setShown(PAGE_SIZE);
    setKeptId(null);
  };

  const matches = useMemo(() => listPolicies(policies, query, rowLoad), [policies, query, rowLoad]);
  const visible = useMemo(
    () => matches.slice(0, visibleCount(matches, shown, keptId)),
    [matches, shown, keptId],
  );
  const narrowed = isNarrowed(query);
  const remaining = matches.length - visible.length;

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

  const openPolicy = openId ? (policies.find((policy) => policy.agentId === openId) ?? null) : null;
  const dirty =
    editing &&
    (draft.dailyBudget !== baseline.dailyBudget ||
      draft.perTxMax !== baseline.perTxMax ||
      draft.approvalThreshold !== baseline.approvalThreshold);

  /** Drops the message about one agent, leaving a result still waiting to be read for another. */
  const clearFeedback = (agentId: string | null) =>
    setFeedback((current) => (current?.agentId === agentId ? null : current));

  const openDrawer = (policy: AgentPolicy, trigger: HTMLElement, options?: { edit: boolean }) => {
    triggerRef.current = trigger;
    setKeptId(policy.agentId);
    if (options?.edit) {
      startEdit(policy);
    } else {
      setEditing(false);
      setErrors({});
      clearFeedback(policy.agentId);
    }
    setOpenId(policy.agentId);
  };

  const closeDrawer = () => {
    setEditing(false);
    setErrors({});
    clearFeedback(openId);
    setOpenId(null);
  };

  const retryRow = (agentId: string) => {
    setKeptId(agentId);
    const agent = agentsRef.current.get(agentId);
    const gen = runRef.current;
    if (agent) void loadAgentPolicy(agent, () => runRef.current !== gen);
  };

  const startEdit = (policy: AgentPolicy) => {
    const current = policy.versions[0].rules;
    const isFirst = policy.versions[0].version === 0;
    const initial: Draft = {
      dailyBudget: isFirst ? DEFAULT_DISPLAY_LIMITS.dailyBudget : current.dailyBudget,
      perTxMax: isFirst ? DEFAULT_DISPLAY_LIMITS.perTxMax : current.perTxMax,
      approvalThreshold: isFirst
        ? DEFAULT_DISPLAY_LIMITS.approvalThreshold
        : current.approvalThreshold,
    };
    setDraft(initial);
    setBaseline(initial);
    setErrors({});
    clearFeedback(policy.agentId);
    setEditing(true);
  };

  const validateDraft = () => {
    const found = validate(draft);
    setErrors(found);
    return Object.keys(found).length === 0;
  };

  /** The API rules a new version is built on: the review shows them and the publish sends them. */
  const rulesToBuildOn = (policy: AgentPolicy): ApiPolicyRules => {
    const latest = policy.versions[0];
    return (
      apiRulesByAgent[policy.agentId] ??
      (latest.version === 0 ? defaultApiRules() : displayRulesToApiRules(latest.rules))
    );
  };

  /** Shows a publish result, and closes the form only if it still belongs to the published agent. */
  const settle = (agentId: string, result: NonNullable<DrawerFeedback>) => {
    if (openIdRef.current === agentId) setEditing(false);
    setFeedback({ ...result, agentId });
  };

  const publish = async (policy: AgentPolicy) => {
    if (!validateDraft()) return;
    // A message from an earlier attempt must not read as the result of this one.
    clearFeedback(policy.agentId);

    const latest = policy.versions[0];
    const isFirst = latest.version === 0;

    if (!live) {
      const next: PolicyVersion = {
        version: latest.version + 1,
        status: "ACTIVE",
        publishedAt: new Date().toISOString(),
        publishedBy: "you (demo)",
        hash: "pending — computed by the backend",
        anchored: false,
        note: "Published from the console (demo).",
        rules: applyDraft(latest.rules, draft),
      };
      setPolicies((current) => withPublishedVersion(current, policy.agentId, next));
      settle(policy.agentId, {
        tone: "success",
        text: `${policy.agentName}: version ${next.version} is now active (local demo only).`,
      });
      return;
    }

    const rules = mergeDisplayIntoApiRules(rulesToBuildOn(policy), draft);

    try {
      setBusyIds((current) => [...current, policy.agentId]);
      const created = await api.createPolicy(policy.agentId, rules);
      const nextVersion: PolicyVersion = {
        version: created.version,
        status: "ACTIVE",
        publishedAt: created.createdAt,
        publishedBy: created.createdBySubject,
        hash: created.policyHash,
        anchored: false,
        note: isFirst
          ? "First policy published via API."
          : `Published version ${created.version} via API.`,
        rules: applyDraft(latest.rules, draft),
      };
      setPolicies((current) => withPublishedVersion(current, policy.agentId, nextVersion));
      setApiRulesByAgent((current) => ({
        ...current,
        [policy.agentId]: created.rules,
      }));
      settle(policy.agentId, {
        tone: "success",
        text: `${policy.agentName}: version ${created.version} is active. Hash ${shortHash(created.policyHash)}.`,
      });
    } catch (error) {
      if (publishWasRejected(error)) {
        // The form stays open with what was typed.
        const failure = describeApiError(error, { mode: "saving", subject: "spending rules" });
        setFeedback({
          agentId: policy.agentId,
          tone: failure.tone,
          text: `${policy.agentName}: ${failure.text} The active version is unchanged.`,
        });
      } else {
        // Publishing again could create a second version, so close the form and read what is saved.
        settle(policy.agentId, {
          tone: "warning",
          text: `${policy.agentName}: the publish could not be confirmed, so the new version may or may not be saved. The rules are being reloaded; check the active version before you publish again.`,
        });
        retryRow(policy.agentId);
      }
    } finally {
      setBusyIds((current) => current.filter((id) => id !== policy.agentId));
    }
  };

  const stillLoading = Object.values(rowLoad).filter((state) => state.kind === "loading").length;
  const failedCount = Object.values(rowLoad).filter((state) => state.kind === "failed").length;
  // Announced once, when the run's fetching has finished (not per agent).
  const loadedMessage =
    runFetched && !loading && stillLoading === 0
      ? failedCount > 0
        ? `Spending rules loaded. ${failedCount} couldn't load.`
        : "Spending rules loaded."
      : null;

  return (
    <section className="space-y-5">
      <PageHeader
        compact
        title="Spending rules"
        description={
          <>
            Set what each agent can spend and when a person has to review. Every change is saved as a new{" "}
            <Term id="policy-version">policy version</Term>.
          </>
        }
        eyebrow={
          <StatusBadge tone={live ? "success" : "neutral"}>
            {live ? "Live API" : "Demo data · changes are not saved"}
          </StatusBadge>
        }
      />

      {/* Always mounted so messages are announced. */}
      <div className="space-y-3" aria-live="polite">
        {!canWrite ? (
          <Notice tone="warning">
            Your current demo role can view spending rules but cannot change them. Switch to Owner or
            Finance admin. The API still rejects unauthorized writes.
          </Notice>
        ) : null}
        {loading ? <p className="sr-only">Loading agents…</p> : null}
        {loadedMessage ? <p className="sr-only">{loadedMessage}</p> : null}
        {feedback && !openPolicy ? <Notice tone={feedback.tone}>{feedback.text}</Notice> : null}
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

      {policies.length > 0 && (narrowed || matches.length > PAGE_SIZE) ? (
        <p role="status" className="-mt-2 text-sm text-brand-muted">
          Showing {visible.length} of {matches.length} {matches.length === 1 ? "agent" : "agents"}.
        </p>
      ) : null}

      {/* Not a live region: it changes once per agent and must not be announced each time. */}
      {!loading && stillLoading > 0 ? (
        <p className="-mt-2 text-sm text-brand-muted">Loading spending rules… {stillLoading} left.</p>
      ) : null}

      {/* Takes focus when the row that opened the drawer is no longer listed, even if the list is empty. */}
      <div ref={listRef} tabIndex={-1} className="outline-none">
        {loading ? (
          <PolicyTableSkeleton />
        ) : loadFailure && policies.length === 0 ? null : policies.length === 0 ? (
          <EmptyState
            title="No agents yet"
            description="Create an agent first, then set its spending rules here."
            action={<ButtonLink href="/agents">Go to agents</ButtonLink>}
          />
        ) : visible.length === 0 ? (
          <EmptyState
            title="No agents match"
            description="Try another status or search, or clear the filters."
            action={
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <PolicyTable
            policies={visible}
            load={rowLoad}
            canWrite={canWrite}
            onOpen={openDrawer}
            onRetry={retryRow}
          />
        )}
      </div>

      {remaining > 0 ? (
        <div className="flex justify-center">
          <Button variant="secondary" onClick={() => setShown((count) => count + PAGE_SIZE)}>
            Show {Math.min(PAGE_SIZE, remaining)} more
          </Button>
        </div>
      ) : null}

      {openPolicy ? (
        <PolicyDrawer
          key={openPolicy.agentId}
          policy={openPolicy}
          state={rowLoad[openPolicy.agentId]}
          canWrite={canWrite}
          basedOn={live ? rulesToBuildOn(openPolicy) : null}
          busy={busyIds.includes(openPolicy.agentId)}
          editing={editing}
          draft={draft}
          errors={errors}
          dirty={dirty}
          feedback={feedback?.agentId === openPolicy.agentId ? feedback : null}
          onStartEdit={() => startEdit(openPolicy)}
          onCancelEdit={() => setEditing(false)}
          onDraftChange={setDraft}
          onValidate={validateDraft}
          onPublish={() => void publish(openPolicy)}
          onRetry={() => retryRow(openPolicy.agentId)}
          onClose={closeDrawer}
        />
      ) : null}
    </section>
  );
}
