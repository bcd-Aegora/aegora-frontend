"use client";

import { FormEvent, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { INITIAL_AGENTS } from "./mockAgents";
import { STATUS_CLASS } from "./statusStyles";
import type { Agent, AgentStatus } from "./types";

function nextId(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 24);
  return `agt_${slug || "agent"}_${Date.now().toString(36)}`;
}

export function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>(INITIAL_AGENTS);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [filter, setFilter] = useState<AgentStatus | "ALL">("ALL");

  const visible = useMemo(
    () => (filter === "ALL" ? agents : agents.filter((agent) => agent.status === filter)),
    [agents, filter],
  );

  const counts = useMemo(() => {
    return agents.reduce(
      (acc, agent) => {
        acc[agent.status] += 1;
        return acc;
      },
      { ACTIVE: 0, PAUSED: 0, REVOKED: 0 } as Record<AgentStatus, number>,
    );
  }, [agents]);

  const onCreate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setNote("Name the agent (at least 2 characters).");
      return;
    }
    if (agents.some((agent) => agent.name.toLowerCase() === trimmed.toLowerCase())) {
      setNote("An agent with that name already exists in this demo list.");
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
    setName("");
    setNote(`Created ${trimmed}. Demo only — nothing was saved to a backend.`);
  };

  const setStatus = (id: string, status: AgentStatus) => {
    setAgents((current) =>
      current.map((agent) =>
        agent.id === id ? { ...agent, status, updatedAt: new Date().toISOString() } : agent,
      ),
    );
    setNote(
      status === "PAUSED"
        ? "Agent paused in this demo list. Preflight would fail closed once the API is wired."
        : status === "REVOKED"
          ? "Agent revoked in this demo list. Revocation is permanent in product policy."
          : "Agent set back to ACTIVE in this demo list.",
    );
  };

  return (
    <section className="space-y-5 sm:space-y-7">
      <PageHeader
        title="Agents"
        description="Register and control agents that may propose payments. Status changes are demo-only until the API is connected."
      />
      <p className="text-sm text-brand-muted">
        Illustrative workspace data — not live agents, wallets, or preflight decisions.
      </p>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] sm:gap-3">
        {(
          [
            ["ALL", agents.length],
            ["ACTIVE", counts.ACTIVE],
            ["PAUSED", counts.PAUSED],
            ["REVOKED", counts.REVOKED],
          ] as const
        ).map(([key, value]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={
              filter === key
                ? "rounded-lg border border-brand-indigo/30 bg-brand-ice px-3 py-3 text-left"
                : "rounded-lg border border-brand-indigo/10 bg-white px-3 py-3 text-left hover:border-brand-indigo/25"
            }
            aria-pressed={filter === key}
          >
            <span className="block text-xs text-brand-muted">{key === "ALL" ? "All" : key}</span>
            <strong className="font-display text-2xl text-brand-indigo">{value}</strong>
          </button>
        ))}
      </div>

      <form
        onSubmit={onCreate}
        className="grid gap-3 rounded-xl border border-brand-indigo/10 bg-white p-3 sm:p-4 md:grid-cols-[1fr_auto] md:items-end"
      >
        <label className="grid gap-2 text-sm font-semibold">
          New agent name
          <input
            className="min-h-11 w-full rounded-lg border border-brand-indigo/15 bg-brand-pearl px-3 text-base font-[inherit] text-ink outline-none focus:border-brand-indigo focus:shadow-[0_0_0_4px_#cab2f633] sm:text-sm"
            name="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="ResearchBot"
            autoComplete="off"
            required
            minLength={2}
          />
        </label>
        <Button type="submit" className="min-h-11 w-full md:w-auto">
          Create agent
        </Button>
      </form>

      <p className="min-h-5 text-sm text-brand-muted" role="status">
        {note}
      </p>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-brand-indigo/20 bg-white px-4 py-10 text-center text-brand-muted">
          No agents in this filter. Create one above, or switch the filter.
        </div>
      ) : (
        <ul className="space-y-3">
          {visible.map((agent) => (
            <li
              key={agent.id}
              className="rounded-xl border border-brand-indigo/10 bg-white p-4 shadow-[0_8px_24px_#192b7808]"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-semibold tracking-tight">{agent.name}</h2>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_CLASS[agent.status]}`}
                    >
                      {agent.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-brand-muted">
                    {agent.walletLabel} · {agent.network}
                  </p>
                  <p className="mt-1 text-xs text-brand-muted">
                    Updated {new Date(agent.updatedAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {agent.status === "ACTIVE" ? (
                    <Button type="button" variant="ghost" onClick={() => setStatus(agent.id, "PAUSED")}>
                      Pause
                    </Button>
                  ) : null}
                  {agent.status === "PAUSED" ? (
                    <Button type="button" variant="ghost" onClick={() => setStatus(agent.id, "ACTIVE")}>
                      Resume
                    </Button>
                  ) : null}
                  {agent.status !== "REVOKED" ? (
                    <Button type="button" variant="ghost" onClick={() => setStatus(agent.id, "REVOKED")}>
                      Revoke
                    </Button>
                  ) : (
                    <span className="px-2 py-1.5 text-sm text-brand-muted">No further actions</span>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
