"use client";

import { useEffect, useRef, useState } from "react";
import { Button, ButtonLink, SectionHeading, SelectField } from "@/components/ui";
import type { ApiAgent } from "@/lib/api/types";
import type { Loaded } from "./loaded";
import { curlSnippet, fetchSnippet, sampleBody } from "./snippets";

type CopyState = "idle" | "copied" | "failed";

function CodeBlock({ label, code }: { label: string; code: string }) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  async function copy() {
    let next: CopyState = "failed";
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(code);
        next = "copied";
      }
    } catch {
      next = "failed";
    }
    setState(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2000);
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold">{label}</p>
        <div className="flex items-center gap-2">
          <span role="status" className="text-xs text-brand-muted">
            {state === "copied" ? "Copied" : state === "failed" ? "Could not copy" : ""}
          </span>
          <Button variant="secondary" onClick={copy} aria-label={`Copy ${label} snippet`}>
            Copy
          </Button>
        </div>
      </div>
      <pre className="overflow-x-auto rounded-xl border border-ink/10 bg-white p-3 text-xs">
        <code className="font-mono">{code}</code>
      </pre>
    </div>
  );
}

const DECISION_STEPS: { label: string; text: string }[] = [
  { label: "ALLOW", text: "proceed with the payment." },
  { label: "REVIEW", text: "wait: a person decides in Approvals; do not retry with a new key." },
  { label: "BLOCK", text: "stop; read the reason codes below." },
];

export function QuickstartSection({
  live,
  workspaceId,
  agentId,
  agents,
  onAgentChange,
}: {
  live: boolean;
  workspaceId: string;
  agentId: string;
  agents: Loaded<ApiAgent>;
  onAgentChange: (id: string) => void;
}) {
  const body = sampleBody(agentId || "YOUR_AGENT_ID");

  return (
    <section aria-label="Quickstart" className="space-y-4">
      <SectionHeading title="Quickstart" hint="Three steps from an agent to a decision." />

      <p className="text-sm text-brand-muted">
        Prefer a guarded wrapper? The sibling package{" "}
        <code className="font-mono text-xs">@aegora/agent-sdk</code> in{" "}
        <code className="font-mono text-xs">aegora-backend/packages/aegora-agent-sdk</code> runs
        validate → preflight → settle only on ALLOW. It never takes signing keys; the backend still
        owns every policy decision.
      </p>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">1. Choose an agent</h3>
        {!live ? (
          <p className="text-sm text-brand-muted">
            Connect the API to list your agents. The snippet below uses a placeholder id.
          </p>
        ) : agents.status === "loading" ? (
          <p role="status" className="text-sm text-brand-muted">
            Loading agents…
          </p>
        ) : agents.status === "failed" ? null : agents.items.length === 0 ? (
          <div className="glass-thin flex flex-wrap items-center justify-between gap-3 rounded-xl p-3 text-sm">
            <p>No agents yet.</p>
            <ButtonLink href="/agents" variant="secondary">
              Create an agent
            </ButtonLink>
          </div>
        ) : (
          <SelectField label="Agent for the snippet" value={agentId} onChange={(e) => onAgentChange(e.target.value)}>
            <option value="">Choose an agent</option>
            {agents.items.map((agent) => (
              <option key={agent.id} value={agent.id} disabled={agent.status !== "ACTIVE"}>
                {agent.name} ({agent.id})
                {agent.status === "PAUSED" ? " (paused)" : agent.status === "REVOKED" ? " (revoked)" : ""}
              </option>
            ))}
          </SelectField>
        )}
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold">2. Send a preflight</h3>
        <CodeBlock label="curl" code={curlSnippet(body, workspaceId)} />
        <CodeBlock label="fetch" code={fetchSnippet(body, workspaceId)} />
        <p className="text-sm text-brand-muted">
          Authentication: API keys are not issued yet. These snippets only work from a server that holds the
          workspace service credential, sent as <code className="font-mono text-xs">AEGORA_API_TOKEN</code>, with the{" "}
          <code className="font-mono text-xs">x-workspace-id</code> header. Set{" "}
          <code className="font-mono text-xs">AEGORA_API_URL</code> to your Aegora API. The console below works through
          your signed-in session instead.
        </p>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">3. Handle the decision</h3>
        <ul className="space-y-1 text-sm">
          {DECISION_STEPS.map((step) => (
            <li key={step.label}>
              <span className="font-semibold">{step.label}</span>: {step.text}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
