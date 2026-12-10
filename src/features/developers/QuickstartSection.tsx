"use client";

import { useState } from "react";
import { ButtonLink, DecisionBadge, SectionHeading } from "@/components/ui";
import type { Decision } from "@/lib/domain/decision";
import type { ApiAgent } from "@/lib/api/types";
import { CodeBlock } from "./CodeBlock";
import type { Loaded } from "./loaded";
import { curlSnippet, fetchSnippet, sampleBody, sdkSnippet } from "./snippets";

type SnippetKind = "curl" | "fetch" | "sdk";

const DECISIONS: Decision[] = ["ALLOW", "REVIEW", "BLOCK"];

const DECISION_NEXT: Record<Decision, string> = {
  ALLOW: "Proceed with the payment.",
  REVIEW: "Wait for Approvals. Do not retry with a new key.",
  BLOCK: "Stop. Read the reason codes below.",
};

export function QuickstartSection({
  live,
  workspaceId,
  agentId,
  agents,
}: {
  live: boolean;
  workspaceId: string;
  agentId: string;
  agents: Loaded<ApiAgent>;
}) {
  const [kind, setKind] = useState<SnippetKind>("curl");
  const body = sampleBody(agentId || "YOUR_AGENT_ID");
  const selected =
    agents.status === "ready" ? agents.items.find((agent) => agent.id === agentId) : undefined;
  const code =
    kind === "curl"
      ? curlSnippet(body, workspaceId)
      : kind === "fetch"
        ? fetchSnippet(body, workspaceId)
        : sdkSnippet(body, workspaceId);

  return (
    <section aria-label="Quickstart" className="space-y-4">
      <SectionHeading
        title="Call it from your agent"
        hint="Copy a request that matches the agent selected above. The console uses your signed-in session; these snippets need a server credential."
      />

      <div className="glass-thin space-y-4 rounded-2xl p-4 sm:p-5">
        <p className="text-sm leading-relaxed text-brand-muted">
          {!live ? (
            <>Connect the API to fill a real agent id. Until then the snippet uses a placeholder.</>
          ) : agents.status === "loading" ? (
            <span role="status">Loading agents…</span>
          ) : agents.status === "failed" ? (
            <>Agent list failed to load. Fix the error above, then the snippet can use a real id.</>
          ) : !selected ? (
            agents.items.length === 0 ? (
              <span className="inline-flex flex-wrap items-center gap-3">
                No agents yet.
                <ButtonLink href="/agents" variant="secondary">
                  Create an agent
                </ButtonLink>
              </span>
            ) : (
              <>Choose an agent in the preflight console so the snippet uses a real id.</>
            )
          ) : (
            <>
              Snippet agent:{" "}
              <span className="font-medium text-ink">{selected.name}</span>
              <span className="font-mono text-xs"> ({selected.id})</span>
            </>
          )}
        </p>

        <div role="tablist" aria-label="Snippet language" className="flex w-fit gap-1 rounded-full bg-brand-ice p-1">
          {(
            [
              ["curl", "curl"],
              ["fetch", "fetch"],
              ["sdk", "SDK"],
            ] as const
          ).map(([value, label]) => {
            const selectedTab = kind === value;
            return (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={selectedTab}
                onClick={() => setKind(value)}
                className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold transition md:min-h-8 ${
                  selectedTab
  ? "bg-brand-fill text-brand-on-fill"
  : "text-brand-indigo hover:bg-surface-hover"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <CodeBlock
          label={kind === "curl" ? "curl" : kind === "fetch" ? "fetch" : "@aegora/agent-sdk"}
          code={code}
        />

        <p className="max-w-[68ch] text-sm leading-relaxed text-brand-muted">
          Send <code className="font-mono text-xs">AEGORA_API_TOKEN</code> as a Bearer token with{" "}
          <code className="font-mono text-xs">x-workspace-id</code>. Point{" "}
          <code className="font-mono text-xs">AEGORA_API_URL</code> at your Aegora API.
          {kind === "sdk" ? (
            <>
              {" "}
              Install from{" "}
              <code className="font-mono text-xs">aegora-backend/packages/aegora-agent-sdk</code>. The
              helper settles only on ALLOW and never takes signing keys. Use{" "}
              <code className="font-mono text-xs">safeForPrompt</code> before any LLM context.
            </>
          ) : (
            <>
              {" "}
              Prefer a wrapper? Open the SDK tab for{" "}
              <code className="font-mono text-xs">@aegora/agent-sdk</code>.
            </>
          )}
        </p>

        <div>
          <p className="text-sm font-semibold text-ink">Handle the decision</p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-3">
            {DECISIONS.map((decision) => (
              <li key={decision} className="rounded-xl bg-white/70 px-3 py-3">
                <DecisionBadge decision={decision} />
                <p className="mt-2 text-sm leading-snug text-brand-muted">{DECISION_NEXT[decision]}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
