"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import {
  Button,
  Card,
  CheckboxField,
  Field,
  Notice,
  PageHeader,
  PermissionDenied,
  SelectField,
  StatePanel,
  StatusBadge,
  Stepper,
} from "@/components/ui";
import { ApiClient } from "@/lib/api/client";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { displayToBaseUnits } from "@/lib/money";
import { DecisionStep } from "./DecisionStep";
import { describePreflightError } from "./describePreflightError";
import { EvidencePanel } from "./EvidencePanel";
import { buildLivePolicyRules, providerSlug } from "./livePolicy";
import { evidenceFromPreflight, markLiveReview } from "./liveEvidence";
import { PreflightSidebar } from "./PreflightSidebar";
import {
  createDemoEvidence,
  createDemoPolicy,
  latestDemoEvidence,
  parseDemoAmount,
  reviewDemoEvidence,
  type DemoEvidence,
  type DemoPolicy,
} from "./simulator";

const STEPS = [
  "Create agent",
  "Set policy",
  "Submit intent",
  "Read decision",
  "Inspect evidence",
];
type Environment = "ready" | "denied" | "unavailable";

export function PreflightPage({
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
  const canWriteAgents = can(role, WorkspacePermissions.AGENTS_WRITE);
  const canWritePolicies = can(role, WorkspacePermissions.POLICIES_WRITE);
  const canRunPreflight = can(role, WorkspacePermissions.PREFLIGHT_RUN);
  const canDecide = can(role, WorkspacePermissions.APPROVALS_DECIDE);

  const [step, setStep] = useState(0);
  const [name, setName] = useState("Research assistant");
  const [agent, setAgent] = useState("");
  const [agentId, setAgentId] = useState<string | null>(null);
  const [limit, setLimit] = useState("100.00");
  const [threshold, setThreshold] = useState("25.00");
  const [dailyBudget, setDailyBudget] = useState("1000.00");
  const [policies, setPolicies] = useState<DemoPolicy[]>([]);
  const [amount, setAmount] = useState("40.00");
  const [provider, setProvider] = useState("Atlas Research · demo provider");
  const [verified, setVerified] = useState(true);
  const [evidence, setEvidence] = useState<DemoEvidence | null>(null);
  const [history, setHistory] = useState<DemoEvidence[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [environment, setEnvironment] = useState<Environment>("ready");
  const [resetConfirm, setResetConfirm] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const policy = policies.at(-1);
  const latest = evidence ? latestDemoEvidence(history, evidence.id) : undefined;

  function go(next: number) {
    setError("");
    setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  }

  function submit(event: FormEvent, action: () => void | Promise<void>) {
    event.preventDefault();
    // A second submit while a live call is in flight would create a duplicate agent, policy or preflight.
    if (busy) return;
    setError("");
    void (async () => {
      try {
        await action();
      } catch (cause) {
        setError(describePreflightError(cause));
      }
    })();
  }

  function reset() {
    setAgent("");
    setAgentId(null);
    setName("Research assistant");
    setPolicies([]);
    setEvidence(null);
    setHistory([]);
    setLimit("100.00");
    setThreshold("25.00");
    setDailyBudget("1000.00");
    setAmount("40.00");
    setProvider("Atlas Research · demo provider");
    setVerified(true);
    setEnvironment("ready");
    setResetConfirm(false);
    go(0);
  }

  async function createAgentLive() {
    if (!name.trim()) throw new Error("Give your agent a name.");
    setBusy(true);
    try {
      await api.bootstrapDemo();
      const created = await api.createAgent({
        name: name.trim(),
        walletLabel: "Test wallet · bounded",
        network: "Base Sepolia",
      });
      setAgent(created.name);
      setAgentId(created.id);
      go(1);
    } finally {
      setBusy(false);
    }
  }

  async function publishPolicyLive() {
    if (!agentId) throw new Error("Create an agent first.");
    parseDemoAmount(limit);
    parseDemoAmount(threshold);
    if (parseDemoAmount(threshold) > parseDemoAmount(limit)) {
      throw new Error("The review threshold must be at or below the transaction limit.");
    }
    if (parseDemoAmount(dailyBudget) < parseDemoAmount(limit)) {
      throw new Error("The daily budget must be at least the per-transaction limit, or no payment at the limit could ever pass.");
    }
    setBusy(true);
    try {
      const created = await api.createPolicy(agentId, buildLivePolicyRules(limit, threshold, dailyBudget));
      const next = createDemoPolicy(
        created.version,
        limit,
        threshold,
      );
      setPolicies((previous) => [...previous, next]);
      go(2);
    } finally {
      setBusy(false);
    }
  }

  async function captureLive() {
    if (environment !== "ready") throw new Error("Restore the environment before submitting.");
    if (!agentId) throw new Error("Pick an agent first.");
    if (!live) throw new Error("API is not configured.");
    // Local policy draft is optional: roles without policies:write reuse the agent’s active API policy.
    if (!verified) {
      throw new Error(
        "The live API treats every provider as verified for now, so an unverified provider cannot be tested here. Tick “Provider is verified”, or run without NEXT_PUBLIC_API_BASE_URL to use the browser simulation.",
      );
    }
    const amountBaseUnits = displayToBaseUnits(amount.trim());
    const providerId = providerSlug(provider);
    setBusy(true);
    try {
      const result = await api.preflight({
        agentId,
        idempotencyKey: `pf_${crypto.randomUUID()}`,
        amountBaseUnits,
        asset: "USDC",
        network: "eip155:84532",
        providerId,
        category: "Data",
      });
      const snapshot = evidenceFromPreflight({
        result,
        agentName: agent,
        amountBaseUnits,
        provider: provider.trim(),
        verified: true,
      });
      setEvidence(snapshot);
      setHistory((previous) => [...previous, snapshot]);
      go(3);
    } finally {
      setBusy(false);
    }
  }

  function captureDemo() {
    if (environment !== "ready") throw new Error("Restore the demo environment before submitting.");
    if (!policy) throw new Error("Save a policy version first.");
    const snapshot = createDemoEvidence(
      agent,
      policy,
      {
        amountCents: parseDemoAmount(amount),
        provider: provider.trim(),
        verified,
      },
      `demo-${history.length + 1}`,
      new Date().toISOString(),
    );
    setEvidence(snapshot);
    setHistory((previous) => [...previous, snapshot]);
    go(3);
  }

  async function recordLiveReview(approve: boolean) {
    if (!evidence || !evidence.approvalId) {
      throw new Error("No approval id on this decision.");
    }
    if (evidence !== latest) {
      setError("This snapshot is historical. Return to the latest decision before taking an action.");
      return;
    }
    setBusy(true);
    try {
      if (approve) {
        await api.approve(evidence.approvalId, "Approved from preflight console");
      } else {
        await api.reject(evidence.approvalId, "Rejected from preflight console");
      }
      const next = markLiveReview(evidence, approve);
      setEvidence(next);
      setHistory((previous) => [...previous, next]);
    } finally {
      setBusy(false);
    }
  }

  function reviewDecision(approve: boolean) {
    if (!evidence) return;
    if (live) {
      void recordLiveReview(approve).catch((cause) =>
        setError(describePreflightError(cause, approve ? "Approve failed." : "Reject failed.")),
      );
    } else {
      record(reviewDemoEvidence(evidence, approve));
    }
  }

  function record(next: DemoEvidence) {
    if (evidence !== latest) {
      setError("This snapshot is historical. Return to the latest decision before taking an action.");
      return;
    }
    setEvidence(next);
    setHistory((previous) => [...previous, next]);
  }

  if (!canRunPreflight) {
    return (
      <PermissionDenied title="Policy simulator is not available for this role">
        <p>
          Reviewers investigate evidence; they do not run preflight. Switch to Owner, Finance admin,
          or Developer.
        </p>
      </PermissionDenied>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Give an agent boundaries."
        description={
          live
            ? "Create an agent, publish a policy, and run a real preflight against the Nest API. REVIEW decisions also appear under Approvals."
            : "Create an agent, pin a policy, and follow one spending request all the way to its evidence in this browser simulation."
        }
        eyebrow={
          <StatusBadge tone={live ? "success" : "neutral"}>
            {live ? "Live API" : "Browser simulation"}
          </StatusBadge>
        }
        actions={
          <Button variant="secondary" onClick={() => setResetConfirm(true)}>
            Reset
          </Button>
        }
      />
      {live ? (
        <Notice tone="info">
          Connected to the API. Agents, policies, preflight, and human approve/reject are persisted.
          Settlement is not wired yet. Category is fixed to Data · network eip155:84532 · asset USDC.
        </Notice>
      ) : (
        <Notice>
          No wallet, API, or payment network is connected. Everything here is illustrative and lives in
          this page only. Set NEXT_PUBLIC_API_BASE_URL to use the live API.
        </Notice>
      )}
      {resetConfirm && (
        <Card tone="attention" className="space-y-3">
          <p className="font-semibold">Clear this session?</p>
          <p className="text-sm text-brand-muted">
            Clears the guided flow on this page. Live API records already saved stay in the database.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="danger" onClick={reset}>
              Clear and restart
            </Button>
            <Button variant="secondary" onClick={() => setResetConfirm(false)}>
              Keep working
            </Button>
          </div>
        </Card>
      )}
      <Stepper label="Guided demo progress" steps={STEPS} current={step} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          <Card tone="featured" className="space-y-5 !p-5 sm:!p-7">
            <h2 ref={heading} tabIndex={-1} className="text-2xl outline-none sm:text-3xl">
              <span className="text-brand-muted">{step + 1}.</span> {STEPS[step]}
            </h2>
            {error && <Notice tone="danger">{error}</Notice>}

            {step === 0 && (
              <form
                onSubmit={(event) =>
                  submit(event, () => {
                    if (!canWriteAgents) {
                      const existing = name.trim();
                      if (!existing) throw new Error("Enter an existing agent id.");
                      setAgent(existing);
                      setAgentId(existing);
                      go(1);
                      return;
                    }
                    if (live) return createAgentLive();
                    if (!name.trim()) throw new Error("Give your demo agent a name.");
                    setAgent(name.trim());
                    go(1);
                  })
                }
                className="space-y-5"
              >
                {canWriteAgents ? (
                  <>
                    <p className="text-sm leading-relaxed text-brand-muted">
                      {live
                        ? "Creates a real agent in workspace ws_demo via POST /v1/agents."
                        : "Imagine an assistant purchasing research on your behalf. This does not create a real account."}
                    </p>
                    <Field
                      label="Agent name"
                      value={name}
                      maxLength={60}
                      required
                      onChange={(event) => setName(event.target.value)}
                    />
                    <Button type="submit" disabled={busy}>
                      {live ? "Create agent →" : "Create demo agent →"}
                    </Button>
                  </>
                ) : (
                  <>
                    <Notice tone="info">
                      Your demo role cannot create agents. Paste an existing agent id from the Agents page.
                    </Notice>
                    <Field
                      label="Existing agent id"
                      value={name}
                      required
                      onChange={(event) => setName(event.target.value)}
                      placeholder="cm…"
                    />
                    <Button type="submit" disabled={busy}>
                      Continue with agent →
                    </Button>
                  </>
                )}
              </form>
            )}

            {step === 1 && (
              <form
                className="space-y-5"
                onSubmit={(event) =>
                  submit(event, () => {
                    if (!canWritePolicies) {
                      go(2);
                      return;
                    }
                    if (live) return publishPolicyLive();
                    const next = createDemoPolicy(policies.length + 1, limit, threshold);
                    setPolicies((previous) => [...previous, next]);
                    go(2);
                  })
                }
              >
                {!canWritePolicies ? (
                  <Notice tone="info">
                    Your demo role cannot publish policies. Continue to run preflight against the agent’s active policy.
                  </Notice>
                ) : null}
                <p className="text-sm leading-relaxed text-brand-muted">
                  A saved version cannot be edited. Each publish creates a new immutable version.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Transaction limit · USDC"
                    inputMode="decimal"
                    required
                    value={limit}
                    onChange={(event) => setLimit(event.target.value)}
                    hint="Amounts above this limit are blocked."
                  />
                  <Field
                    label="Human-review threshold · USDC"
                    inputMode="decimal"
                    required
                    value={threshold}
                    onChange={(event) => setThreshold(event.target.value)}
                    hint="Amounts above this threshold require review."
                  />
                </div>
                {live ? (
                  <Field
                    label="Daily budget · USDC"
                    inputMode="decimal"
                    required
                    value={dailyBudget}
                    onChange={(event) => setDailyBudget(event.target.value)}
                    hint="Total this agent may spend per day. Must be at least the transaction limit."
                  />
                ) : null}
                <p className="rounded-xl bg-brand-ice/50 p-3 text-sm">
                  {live
                    ? "Fixed live rules: USDC · eip155:84532 · categories Data/Search/Reports · 20 requests per hour."
                    : "Fixed demo rule: only verified providers. Asset: Demo USDC. Network: Base Sepolia (illustrative)."}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" disabled={busy}>
                    {canWritePolicies
                      ? `Save policy v${policies.length + 1} →`
                      : "Continue with active policy →"}
                  </Button>
                  {policy && canWritePolicies ? (
                    <Button variant="secondary" onClick={() => go(2)}>
                      Keep v{policy.version}
                    </Button>
                  ) : null}
                </div>
              </form>
            )}

            {step === 2 && (
              <form
                className="space-y-5"
                onSubmit={(event) =>
                  submit(event, () => {
                    if (!canRunPreflight) {
                      throw new Error("Your demo role cannot run preflight.");
                    }
                    return live ? captureLive() : captureDemo();
                  })
                }
              >
                <p className="text-sm text-brand-muted">
                  Submit a proposed purchase
                  {policy ? ` against policy v${policy.version}` : " against the agent’s active policy"}.
                </p>
                <Field
                  label="Requested amount · USDC"
                  inputMode="decimal"
                  required
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                />
                <Field
                  label="Provider name"
                  value={provider}
                  maxLength={80}
                  required
                  onChange={(event) => setProvider(event.target.value)}
                />
                <CheckboxField
                  checked={verified}
                  onChange={(event) => setVerified(event.target.checked)}
                  disabled={live}
                >
                  Provider is verified{live ? " (live trust stub always verified)" : " in this demonstration"}
                </CheckboxField>
                <div className="flex flex-wrap gap-2" aria-label="Example request presets">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setAmount("10.00");
                      setVerified(true);
                    }}
                  >
                    Try 10.00 · ALLOW
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setAmount("40.00");
                      setVerified(true);
                    }}
                  >
                    Try 40.00 · REVIEW
                  </Button>
                  {!live ? (
                    <Button variant="secondary" onClick={() => setVerified(false)}>
                      Try unverified provider
                    </Button>
                  ) : null}
                </div>
                {!live ? (
                  <SelectField
                    label="Demo environment"
                    value={environment}
                    onChange={(event) => setEnvironment(event.target.value as Environment)}
                  >
                    <option value="ready">Ready · local evaluation</option>
                    <option value="denied">Preview permission denied</option>
                    <option value="unavailable">Preview dependency unavailable</option>
                  </SelectField>
                ) : null}
                {environment === "ready" ? (
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" disabled={busy || !canRunPreflight}>
                      {live ? "Run preflight →" : "Evaluate demo intent →"}
                    </Button>
                    {canWritePolicies ? (
                      <Button variant="secondary" onClick={() => go(1)}>
                        Create a new policy version
                      </Button>
                    ) : null}
                  </div>
                ) : (
                  <StatePanel
                    kind={environment === "denied" ? "denied" : "error"}
                    title={
                      environment === "denied"
                        ? "Demo role cannot submit"
                        : "Demo dependency unavailable"
                    }
                    actions={
                      <Button variant="secondary" onClick={() => setEnvironment("ready")}>
                        Restore ready environment
                      </Button>
                    }
                  >
                    This is a selected failure preview. No request was evaluated.
                  </StatePanel>
                )}
              </form>
            )}

            {step === 3 && evidence && (
              <DecisionStep
                evidence={evidence}
                live={live}
                busy={busy}
                canDecide={canDecide}
                onReview={reviewDecision}
                onPreviewSettlement={record}
                onInspect={() => go(4)}
              />
            )}

            {step === 4 && evidence && (
              <div className="space-y-4">
                <p className="text-sm text-brand-muted">
                  The record below pins the agent, provider, amount, policy version, and decision.
                </p>
                <Notice>
                  {evidence !== latest
                    ? "Historical snapshot · read only."
                    : evidence.simulation
                      ? "Latest local demo snapshot."
                      : "Latest API decision snapshot."}
                </Notice>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={() => {
                      if (latest) {
                        setEvidence(latest);
                        go(3);
                      }
                    }}
                  >
                    Return to latest decision
                  </Button>
                  <Button variant="secondary" onClick={() => go(2)}>
                    Try another intent
                  </Button>
                  <Button variant="secondary" onClick={() => go(1)}>
                    Create next policy version
                  </Button>
                </div>
              </div>
            )}
          </Card>
          {step === 4 && evidence && <EvidencePanel evidence={evidence} />}
        </div>
        <PreflightSidebar
          agent={agent}
          agentId={agentId}
          policies={policies}
          history={history}
          onOpenSnapshot={(item) => {
            setEvidence(item);
            go(4);
          }}
        />
      </div>
    </div>
  );
}
