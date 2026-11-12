"use client";

import Link from "next/link";
import { type CSSProperties, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Term } from "@/components/ui/Term";
import { AgentCard } from "./AgentCard";
import { AgentToolbar } from "./AgentToolbar";
import { validateAgentName } from "./agentName";
import { NewAgentPanel } from "./NewAgentPanel";
import { DEFAULT_QUERY, PAGE_SIZE, isNarrowed, listAgents, networksOf, type ListingQuery } from "./agentListing";
import { FleetSummary } from "./FleetSummary";
import { mapApiAgent } from "./mapApiAgent";
import { INITIAL_AGENTS } from "./mockAgents";
import type { Agent, AgentStatus } from "./types";

type Feedback = {
  tone: "success" | "danger" | "warning";
  text: string;
  field?: "name";
  /** An optional next step shown after the message. */
  link?: { href: string; label: string };
} | null;

/** A new agent has no policy yet, so the natural next step is its spending rules. */
const NEXT_STEP_LINK = { href: "/policies", label: "Set its spending rules →" };

function nextId(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 24);
  return `agt_${slug || "agent"}_${Date.now().toString(36)}`;
}


/** How long a freshly created agent's card keeps its highlight ring. */
const NEW_AGENT_CUE_MS = 2200;

/** Success messages are confirmation, not state: let them fade so the page does not accumulate stale banners. */
const SUCCESS_DISMISS_MS = 6000;

/** Same footprint as a real credential card so the page does not jump when data arrives. */
function AgentCardSkeleton() {
  return (
    <li className="agent-card rounded-[1.5rem] p-5 sm:p-6" aria-hidden="true">
      <div className="space-y-5 motion-safe:animate-pulse">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-full bg-brand-indigo/10" />
          <div className="space-y-2">
            <div className="h-6 w-44 rounded bg-brand-indigo/10" />
            <div className="h-3.5 w-28 rounded bg-brand-indigo/10" />
          </div>
        </div>
        <div className="h-4 w-full max-w-72 rounded bg-brand-indigo/10" />
        <div className="h-px bg-brand-indigo/10" />
        <div className="grid grid-cols-2 gap-6">
          <div className="h-9 rounded bg-brand-indigo/10" />
          <div className="h-9 rounded bg-brand-indigo/10" />
        </div>
        <div className="h-16 rounded-2xl bg-brand-indigo/10" />
        <div className="h-11 w-40 rounded-xl bg-brand-indigo/10" />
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
  const api = useMemo(
    () =>
      new ApiClient({ workspaceId }),
    [workspaceId],
  );
  const live = api.isConfigured();
  const canWrite = can(role, WorkspacePermissions.AGENTS_WRITE);
  const canLifecycle = can(role, WorkspacePermissions.AGENTS_LIFECYCLE);

  const [agents, setAgents] = useState<Agent[]>(live ? [] : INITIAL_AGENTS);
  const [loading, setLoading] = useState(live);
  const [name, setName] = useState("");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [query, setQuery] = useState<ListingQuery>(DEFAULT_QUERY);
  // How many matching cards are on screen. Any change to the query starts again from one page.
  const [shown, setShown] = useState(PAGE_SIZE);
  const [justCreatedId, setJustCreatedId] = useState<string | null>(null);
  // The create form is on demand: the list is what people come here for.
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const newButtonRef = useRef<HTMLButtonElement>(null);
  const [confirmingRevoke, setConfirmingRevoke] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  // A failed load must not render as "No agents yet": the real list is unknown.
  const [loadFailure, setLoadFailure] = useState<ApiFailure | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        await api.bootstrapDemo();
        const rows = await api.listAgents();
        if (!cancelled) {
          setAgents(rows.map(mapApiAgent));
          setFeedback(null);
          setLoadFailure(null);
        }
      } catch (error) {
        if (!cancelled) {
          setLoadFailure(describeApiError(error, { mode: "loading", subject: "agents" }));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, live, reloadKey]);

  useEffect(() => {
    if (feedback?.tone !== "success") return;
    const timer = setTimeout(() => setFeedback(null), SUCCESS_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [feedback]);

  const updateQuery = (patch: Partial<ListingQuery>) => {
    setQuery((current) => ({ ...current, ...patch }));
    setShown(PAGE_SIZE);
  };
  /** Resets search and filters but keeps the chosen sort: sorting is a preference, not a filter. */
  const clearFilters = () => {
    setQuery((current) => ({ ...DEFAULT_QUERY, sort: current.sort }));
    setShown(PAGE_SIZE);
  };

  /** After creating an agent, show the default view (newest first, no filters) so the new card is on screen. */
  const showNewest = (createdId: string) => {
    setCreating(false);
    setQuery(DEFAULT_QUERY);
    setShown(PAGE_SIZE);
    setJustCreatedId(createdId);
  };

  useEffect(() => {
    if (!justCreatedId) return;
    // Bring the new card into view: the panel above it just closed, so the page may be scrolled past it.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(`agent-${justCreatedId}`)?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "center",
    });
    const timer = setTimeout(() => setJustCreatedId(null), NEW_AGENT_CUE_MS);
    return () => clearTimeout(timer);
  }, [justCreatedId]);

  const matches = useMemo(() => listAgents(agents, query), [agents, query]);
  const visible = useMemo(() => matches.slice(0, shown), [matches, shown]);
  const networks = useMemo(() => networksOf(agents), [agents]);
  const narrowed = isNarrowed(query);
  const remaining = matches.length - visible.length;

  const counts = useMemo(
    () =>
      agents.reduce(
        (acc, agent) => {
          acc[agent.status] += 1;
          return acc;
        },
        { ACTIVE: 0, PAUSED: 0, REVOKED: 0 } as Record<AgentStatus, number>,
      ),
    [agents],
  );

  const nameError = feedback?.field === "name" ? feedback.text : null;

  // With no agents the form is the whole point of the page, so it opens by itself and cannot be dismissed.
  const emptyFleet = !loading && !loadFailure && agents.length === 0;
  const formOpen = creating || emptyFleet;
  const closeForm = () => {
    setCreating(false);
    setName("");
    setCreateError(null);
    if (nameError) setFeedback(null);
    newButtonRef.current?.focus();
  };

  const onCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();
    // The panel already blocks these, but Enter or a stale list can still get here, so check again.
    const check = validateAgentName(
      trimmed,
      agents.map((agent) => agent.name),
    );
    if (!check.valid) {
      setFeedback({
        tone: "danger",
        field: "name",
        text: check.message ?? "Name the agent (at least 2 characters).",
      });
      return;
    }
    setCreateError(null);

    if (!live) {
      const created: Agent = {
        id: nextId(trimmed),
        name: trimmed,
        status: "ACTIVE",
        walletLabel: "Test wallet · bounded",
        network: "Base Sepolia",
        updatedAt: new Date().toISOString(),
      };
      setAgents((current) => [created, ...current]);
      showNewest(created.id);
      setName("");
      setFeedback({
        tone: "success",
        text: `Created ${trimmed}. Demo only: set NEXT_PUBLIC_API_BASE_URL to save to the backend.`,
        link: NEXT_STEP_LINK,
      });
      return;
    }

    try {
      setBusyId("create");
      const created = await api.createAgent({
        name: trimmed,
        walletLabel: "Test wallet · bounded",
        network: "Base Sepolia",
      });
      const mapped = mapApiAgent(created);
      setAgents((current) => [mapped, ...current]);
      showNewest(mapped.id);
      setName("");
      setFeedback({ tone: "success", text: `Created ${trimmed} via API.`, link: NEXT_STEP_LINK });
    } catch (error) {
      // Keep the panel open with the name intact and say why, right next to the button.
      setCreateError(describeApiError(error, { mode: "saving", subject: "agents" }).text);
    } finally {
      setBusyId(null);
    }
  };

  const setStatus = async (agent: Agent, status: AgentStatus) => {
    if (!live) {
      setAgents((current) =>
        current.map((item) =>
          item.id === agent.id ? { ...item, status, updatedAt: new Date().toISOString() } : item,
        ),
      );
      setConfirmingRevoke(null);
      setFeedback({
        tone: "success",
        text:
          status === "PAUSED"
            ? `${agent.name} paused (local demo).`
            : status === "REVOKED"
              ? `${agent.name} revoked (local demo).`
              : `${agent.name} resumed (local demo).`,
      });
      return;
    }

    try {
      setBusyId(agent.id);
      const updated =
        status === "PAUSED"
          ? await api.pauseAgent(agent.id)
          : status === "REVOKED"
            ? await api.revokeAgent(agent.id)
            : await api.resumeAgent(agent.id);
      setAgents((current) =>
        current.map((item) => (item.id === agent.id ? mapApiAgent(updated) : item)),
      );
      setConfirmingRevoke(null);
      setFeedback({
        tone: "success",
        text:
          status === "PAUSED"
            ? `${agent.name} paused. Preflight will fail closed.`
            : status === "REVOKED"
              ? `${agent.name} revoked. This cannot be undone.`
              : `${agent.name} resumed.`,
      });
    } catch (error) {
      const failure = describeApiError(error, { mode: "saving", subject: "agents" });
      setFeedback({ tone: failure.tone, text: failure.text });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="space-y-5 sm:space-y-6">
      <PageHeader
        title="Agents"
        description={
          <>
            An <Term id="agent" /> is software that can ask to pay. Only active agents can.
          </>
        }
        next="Create an agent, or pause one you are not sure about. Pausing is reversible."
        actions={
          canWrite && !emptyFleet ? (
            <Button
              ref={newButtonRef}
              aria-expanded={creating}
              aria-controls="new-agent-form"
              variant={creating ? "secondary" : "primary"}
              onClick={() => (creating ? closeForm() : setCreating(true))}
            >
              {creating ? "Close" : "+ New agent"}
            </Button>
          ) : null
        }
        eyebrow={
          <StatusBadge tone={live ? "success" : "neutral"}>
            {live ? "Live API" : "Demo data · local only"}
          </StatusBadge>
        }
      />

      {!loading || agents.length > 0 ? <FleetSummary counts={counts} /> : null}

      {canWrite && formOpen ? (
        <NewAgentPanel
          name={name}
          onNameChange={(value) => {
            setName(value);
            // Typing means the earlier failure no longer describes what is in the field.
            setCreateError(null);
            if (nameError) setFeedback(null);
          }}
          onSubmit={onCreate}
          onCancel={emptyFleet ? undefined : closeForm}
          creating={busyId === "create"}
          disabled={loading}
          existingNames={agents.map((agent) => agent.name)}
          fieldError={nameError}
          submitError={createError}
          autoFocus={!emptyFleet}
        />
      ) : !canWrite ? (
        <Notice tone="warning">
          Your current demo role cannot create agents. Switch to Owner. Pause and revoke also require
          Owner — the API enforces this even if the UI is bypassed.
        </Notice>
      ) : null}

      {(feedback && !nameError) || loadFailure ? (
        <div className="space-y-3">
          {feedback && !nameError ? (
            <Notice tone={feedback.tone}>
              {feedback.text}
              {feedback.link ? (
                <>
                  {" "}
                  <Link href={feedback.link.href} className="font-semibold whitespace-nowrap underline underline-offset-2">
                    {feedback.link.label}
                  </Link>
                </>
              ) : null}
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
        </div>
      ) : null}

      {agents.length > 0 || (!loading && !loadFailure) ? (
        <AgentToolbar
          query={query}
          onChange={updateQuery}
          counts={counts}
          total={agents.length}
          networks={networks}
          narrowed={narrowed}
          onClear={clearFilters}
        />
      ) : null}

      {!loading && agents.length > 0 ? (
        <div className="flex items-baseline justify-between gap-4 px-1">
          <h2 className="font-display text-xl font-semibold tracking-tight">Your agents</h2>
          <p role="status" className="text-sm text-brand-muted tabular-nums">
            {narrowed || matches.length > PAGE_SIZE
              ? `Showing ${visible.length} of ${matches.length} ${matches.length === 1 ? "agent" : "agents"}`
              : `${matches.length} ${matches.length === 1 ? "agent" : "agents"}`}
          </p>
        </div>
      ) : null}

      {loading && agents.length === 0 ? (
        <div role="status" aria-live="polite">
          <span className="sr-only">Loading agents from API…</span>
          <ul className="grid gap-4 lg:grid-cols-2">
            <AgentCardSkeleton />
            <AgentCardSkeleton />
          </ul>
        </div>
      ) : loadFailure && agents.length === 0 ? null : visible.length === 0 ? (
        <EmptyState
          title={agents.length === 0 ? "No agents yet" : "No agents match"}
          description={
            agents.length === 0
              ? "Create your first agent above. Nothing can ask to pay until one exists."
              : "Try another status or search, or create an agent above."
          }
          action={
            agents.length > 0 ? (
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2" aria-busy={loading}>
          {visible.map((agent, index) => (
            <li
              key={agent.id}
              id={`agent-${agent.id}`}
              className="rise flex min-w-0"
              style={{ "--i": Math.min(index, 6) } as CSSProperties}
            >
              <AgentCard
                agent={agent}
                highlight={justCreatedId === agent.id}
                confirming={confirmingRevoke === agent.id}
                busy={busyId === agent.id}
                canLifecycle={canLifecycle}
                onSetStatus={(status) => void setStatus(agent, status)}
                onAskRevoke={() => setConfirmingRevoke(agent.id)}
                onCancelRevoke={() => setConfirmingRevoke(null)}
              />
            </li>
          ))}
        </ul>
      )}

      {remaining > 0 && !loading ? (
        <div className="flex flex-col items-center gap-3">
          <div aria-hidden="true" className="h-1 w-40 overflow-hidden rounded-full bg-brand-indigo/10">
            <div
              className="h-full rounded-full bg-brand-indigo transition-[width] duration-300 motion-reduce:transition-none"
              style={{ width: `${Math.round((visible.length / matches.length) * 100)}%` }}
            />
          </div>
          <Button variant="secondary" onClick={() => setShown((count) => count + PAGE_SIZE)}>
            Show {Math.min(PAGE_SIZE, remaining)} more
          </Button>
        </div>
      ) : null}
    </section>
  );
}
