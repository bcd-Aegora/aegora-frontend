"use client";

import { FormEvent, useEffect, useId, useMemo, useState } from "react";
import { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field } from "@/components/ui/Field";
import { FilterChips } from "@/components/ui/FilterChips";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Term } from "@/components/ui/Term";
import { AgentSpend } from "./AgentSpend";
import { mapApiAgent } from "./mapApiAgent";
import { INITIAL_AGENTS } from "./mockAgents";
import { STATUS_EFFECT, STATUS_LABEL, STATUS_TONE } from "./statusStyles";
import type { Agent, AgentStatus } from "./types";

type Feedback = { tone: "success" | "danger" | "warning"; text: string; field?: "name" } | null;

function nextId(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 24);
  return `agt_${slug || "agent"}_${Date.now().toString(36)}`;
}

/** Fixed locale + UTC so server and browser render identical text (no hydration mismatch). */
function formatUpdated(iso: string): string {
  return `${new Date(iso).toLocaleString("en-US", {
    timeZone: "UTC",
    dateStyle: "medium",
    timeStyle: "short",
  })} UTC`;
}

const FILTERS: readonly (AgentStatus | "ALL")[] = ["ALL", "ACTIVE", "PAUSED", "REVOKED"];

export function AgentsPage({
  workspaceId = "ws_demo",
}: {
  workspaceId?: string;
}) {
  const api = useMemo(
    () =>
      new ApiClient({
        workspaceId,
        token: process.env.NEXT_PUBLIC_API_TOKEN ?? "dev",
      }),
    [workspaceId],
  );
  const live = api.isConfigured();

  const errorId = useId();
  const [agents, setAgents] = useState<Agent[]>(live ? [] : INITIAL_AGENTS);
  const [loading, setLoading] = useState(live);
  const [name, setName] = useState("");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [filter, setFilter] = useState<AgentStatus | "ALL">("ALL");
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

  const visible = useMemo(
    () => (filter === "ALL" ? agents : agents.filter((agent) => agent.status === filter)),
    [agents, filter],
  );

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

  const onCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setFeedback({ tone: "danger", field: "name", text: "Name the agent (at least 2 characters)." });
      return;
    }
    if (agents.some((agent) => agent.name.toLowerCase() === trimmed.toLowerCase())) {
      setFeedback({
        tone: "danger",
        field: "name",
        text: `An agent named ${trimmed} already exists. Pick a different name.`,
      });
      return;
    }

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
      setFilter("ALL");
      setName("");
      setFeedback({
        tone: "success",
        text: `Created ${trimmed}. Demo only: set NEXT_PUBLIC_API_BASE_URL to save to the backend.`,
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
      setAgents((current) => [mapApiAgent(created), ...current]);
      setFilter("ALL");
      setName("");
      setFeedback({ tone: "success", text: `Created ${trimmed} via API.` });
    } catch (error) {
      const failure = describeApiError(error, { mode: "saving", subject: "agents" });
      setFeedback({ tone: failure.tone, text: failure.text });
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
    <section className="space-y-6">
      <PageHeader
        title="Agents"
        description={
          <>
            An <Term id="agent" /> is software that can ask to pay. Only active agents can.
          </>
        }
        next="Create an agent, or pause one you are not sure about. Pausing is reversible."
        eyebrow={
          <StatusBadge tone={live ? "success" : "neutral"}>
            {live ? "Live API" : "Demo data · local only"}
          </StatusBadge>
        }
      />

      <FilterChips
        label="Filter agents by status"
        value={filter}
        onChange={setFilter}
        options={FILTERS.map((key) => ({
          value: key,
          label: key === "ALL" ? "All" : STATUS_LABEL[key],
          count: key === "ALL" ? agents.length : counts[key],
        }))}
      />

      <form
        onSubmit={onCreate}
        noValidate
        className="glass-strong opal-edge grid gap-3 rounded-[1.35rem] p-5 md:grid-cols-[1fr_auto] md:items-end"
      >
        <Field
          label="New agent name"
          name="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="ResearchBot"
          autoComplete="off"
          hint="New agents start Active on Base Sepolia with a bounded test wallet."
          error={nameError}
        />
        <Button type="submit" className="w-full md:w-auto" disabled={busyId === "create" || loading}>
          Create agent
        </Button>
      </form>

      <div id={errorId} className="min-h-5">
        {feedback && !nameError ? <Notice tone={feedback.tone}>{feedback.text}</Notice> : null}
        {loading ? <Notice tone="info">Loading agents from API…</Notice> : null}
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

      {loadFailure && !loading && agents.length === 0 ? null : visible.length === 0 && !loading ? (
        <EmptyState
          title={agents.length === 0 ? "No agents yet" : "No agents match this filter"}
          description={
            agents.length === 0
              ? "Create your first agent above. Nothing can ask to pay until one exists."
              : "Try another status, or create an agent above."
          }
          action={
            agents.length > 0 ? (
              <Button variant="secondary" onClick={() => setFilter("ALL")}>
                Show all agents
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="space-y-3">
          {visible.map((agent) => {
            const confirming = confirmingRevoke === agent.id;
            const busy = busyId === agent.id;
            return (
              <li key={agent.id} className="glass lift rounded-[1.35rem] p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-semibold tracking-tight break-words">{agent.name}</h2>
                      <StatusBadge tone={STATUS_TONE[agent.status]}>
                        {STATUS_LABEL[agent.status]}
                      </StatusBadge>
                    </div>
                    <p className="mt-1 text-sm text-brand-muted">{STATUS_EFFECT[agent.status]}</p>
                    <p className="mt-1.5 text-sm text-brand-muted">
                      {agent.walletLabel} · {agent.network}
                    </p>
                    <p className="mt-1 text-xs text-brand-muted">
                      Updated <time dateTime={agent.updatedAt}>{formatUpdated(agent.updatedAt)}</time>
                    </p>
                    {agent.status !== "REVOKED" ? (
                      <AgentSpend agentId={agent.id} agentName={agent.name} />
                    ) : null}
                  </div>
                  {!confirming ? (
                    <div className="flex flex-wrap gap-2">
                      {agent.status === "ACTIVE" ? (
                        <Button
                          variant="secondary"
                          aria-label={`Pause ${agent.name}`}
                          disabled={busy}
                          onClick={() => void setStatus(agent, "PAUSED")}
                        >
                          Pause
                        </Button>
                      ) : null}
                      {agent.status === "PAUSED" ? (
                        <Button
                          variant="secondary"
                          aria-label={`Resume ${agent.name}`}
                          disabled={busy}
                          onClick={() => void setStatus(agent, "ACTIVE")}
                        >
                          Resume
                        </Button>
                      ) : null}
                      {agent.status !== "REVOKED" ? (
                        <Button
                          variant="danger"
                          aria-label={`Revoke ${agent.name}`}
                          disabled={busy}
                          onClick={() => setConfirmingRevoke(agent.id)}
                        >
                          Revoke…
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                {confirming ? (
                  <div
                    role="alertdialog"
                    aria-label={`Confirm revoking ${agent.name}`}
                    className="mt-4 rounded-lg border border-bad/30 bg-bad-soft p-3 text-sm text-bad-ink"
                  >
                    <p className="font-semibold">Revoke {agent.name}?</p>
                    <p className="mt-1">
                      It will never be able to propose payments again, including from{" "}
                      {agent.walletLabel.toLowerCase()} on {agent.network}. To use it again you would
                      register a new agent. If you only need a break, pause it instead.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        variant="dangerSolid"
                        disabled={busy}
                        onClick={() => void setStatus(agent, "REVOKED")}
                      >
                        Yes, revoke {agent.name}
                      </Button>
                      <Button variant="secondary" onClick={() => setConfirmingRevoke(null)}>
                        Keep it
                      </Button>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
