"use client";

import { FormEvent, useId, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { INITIAL_AGENTS } from "./mockAgents";
import { STATUS_EFFECT, STATUS_LABEL, STATUS_TONE } from "./statusStyles";
import type { Agent, AgentStatus } from "./types";

type Feedback = { tone: "success" | "danger"; text: string } | null;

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

export function AgentsPage() {
  const nameId = useId();
  const errorId = useId();
  const [agents, setAgents] = useState<Agent[]>(INITIAL_AGENTS);
  const [name, setName] = useState("");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [filter, setFilter] = useState<AgentStatus | "ALL">("ALL");
  const [confirmingRevoke, setConfirmingRevoke] = useState<string | null>(null);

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

  const nameError = feedback?.tone === "danger" ? feedback.text : null;

  const onCreate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setFeedback({ tone: "danger", text: "Name the agent (at least 2 characters)." });
      return;
    }
    if (agents.some((agent) => agent.name.toLowerCase() === trimmed.toLowerCase())) {
      setFeedback({
        tone: "danger",
        text: `An agent named ${trimmed} already exists. Pick a different name.`,
      });
      return;
    }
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
      text: `Created ${trimmed}. Demo only: nothing was saved to a backend.`,
    });
  };

  const setStatus = (agent: Agent, status: AgentStatus) => {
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
          ? `${agent.name} paused. Once the API is wired, its payment requests would fail closed.`
          : status === "REVOKED"
            ? `${agent.name} revoked. This cannot be undone.`
            : `${agent.name} resumed.`,
    });
  };

  return (
    <section className="space-y-6">
      <PageHeader
        title="Agents"
        description="Register and control the agents that may propose payments."
        eyebrow={<StatusBadge tone="neutral">Demo data · changes are not saved</StatusBadge>}
      />

      <div role="group" aria-label="Filter agents by status" className="flex flex-wrap gap-2">
        {FILTERS.map((key) => {
          const value = key === "ALL" ? agents.length : counts[key];
          const selected = filter === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              aria-pressed={selected}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm transition md:min-h-10 ${
                selected
                  ? "border-brand-indigo bg-brand-indigo font-semibold text-white"
                  : "border-brand-indigo/15 bg-white text-brand-indigo hover:border-brand-indigo/35"
              }`}
            >
              {key === "ALL" ? "All" : STATUS_LABEL[key]}
              <span
                className={`rounded-full px-1.5 text-xs font-semibold ${
                  selected ? "bg-white/20" : "bg-brand-ice"
                }`}
              >
                {value}
              </span>
            </button>
          );
        })}
      </div>

      <form
        onSubmit={onCreate}
        noValidate
        className="grid gap-3 rounded-xl border border-brand-indigo/10 bg-white p-4 md:grid-cols-[1fr_auto] md:items-end"
      >
        <div className="grid gap-2">
          <label htmlFor={nameId} className="text-sm font-semibold">
            New agent name
          </label>
          <input
            id={nameId}
            className="min-h-11 w-full rounded-lg border border-brand-indigo/15 bg-brand-pearl px-3 text-base font-[inherit] text-ink outline-none focus:border-brand-indigo focus:shadow-[0_0_0_4px_#cab2f633] aria-[invalid=true]:border-[#c2456b] sm:text-sm"
            name="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="ResearchBot"
            autoComplete="off"
            aria-invalid={nameError ? true : undefined}
            aria-describedby={nameError ? errorId : undefined}
          />
          <p className="text-xs text-brand-muted">
            New agents start Active on Base Sepolia with a bounded test wallet.
          </p>
        </div>
        <Button type="submit" className="w-full md:w-auto">
          Create agent
        </Button>
      </form>

      {/* One live region for every outcome so screen readers hear it once. */}
      <div id={errorId} className="min-h-5">
        {feedback ? <Notice tone={feedback.tone}>{feedback.text}</Notice> : null}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="No agents match this filter"
          description="Try another status, or create an agent above."
          action={
            <Button variant="secondary" onClick={() => setFilter("ALL")}>
              Show all agents
            </Button>
          }
        />
      ) : (
        <ul className="space-y-3">
          {visible.map((agent) => {
            const confirming = confirmingRevoke === agent.id;
            return (
              <li
                key={agent.id}
                className="rounded-xl border border-brand-indigo/10 bg-white p-4 shadow-[0_8px_24px_#192b7808]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-semibold tracking-tight break-words">
                        {agent.name}
                      </h2>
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
                  </div>
                  {!confirming ? (
                    <div className="flex flex-wrap gap-2">
                      {agent.status === "ACTIVE" ? (
                        <Button
                          variant="secondary"
                          aria-label={`Pause ${agent.name}`}
                          onClick={() => setStatus(agent, "PAUSED")}
                        >
                          Pause
                        </Button>
                      ) : null}
                      {agent.status === "PAUSED" ? (
                        <Button
                          variant="secondary"
                          aria-label={`Resume ${agent.name}`}
                          onClick={() => setStatus(agent, "ACTIVE")}
                        >
                          Resume
                        </Button>
                      ) : null}
                      {agent.status !== "REVOKED" ? (
                        <Button
                          variant="danger"
                          aria-label={`Revoke ${agent.name}`}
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
                    className="mt-4 rounded-lg border border-[#c2456b]/30 bg-[#ffe9ef] p-3 text-sm text-[#7a2843]"
                  >
                    <p className="font-semibold">Revoke {agent.name}?</p>
                    <p className="mt-1">
                      It will never be able to propose payments again, including from{" "}
                      {agent.walletLabel.toLowerCase()} on {agent.network}. To use it again you
                      would register a new agent. If you only need a break, pause it instead.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        variant="dangerSolid"
                        onClick={() => setStatus(agent, "REVOKED")}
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
