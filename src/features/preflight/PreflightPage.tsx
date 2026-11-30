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
} from "@/components/ui";
import { ApiClient } from "@/lib/api/client";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { displayToBaseUnits } from "@/lib/money";
import { DecisionStep } from "./DecisionStep";
import { describePreflightError } from "./describePreflightError";
import { buildLivePolicyRules, providerSlug } from "./livePolicy";
import { evidenceFromPreflight, markLiveReview, markLiveSettlement } from "./liveEvidence";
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

type Phase = "setup" | "try";
type SetupStep = "agent" | "policy";
type Environment = "ready" | "denied" | "unavailable";

function PhaseIndicator({ phase }: { phase: Phase }) {
  const parts: Array<{ id: Phase; label: string }> = [
    { id: "setup", label: "Boundaries" },
    { id: "try", label: "Try" },
  ];
  return (
    <nav aria-label="Simulator progress" className="flex items-center gap-2 text-sm">
      {parts.map((part, index) => {
        const active = part.id === phase;
        const done = phase === "try" && part.id === "setup";
        return (
          <span key={part.id} className="flex items-center gap-2">
            {index > 0 ? (
              <span aria-hidden="true" className="text-brand-muted/50">
                /
              </span>
            ) : null}
            <span
              className={
                active
                  ? "font-semibold text-brand-indigo"
                  : done
                    ? "text-brand-muted"
                    : "text-brand-muted/70"
              }
              aria-current={active ? "step" : undefined}
            >
              {part.label}
            </span>
          </span>
        );
      })}
    </nav>
  );
}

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
  const canSettle = can(role, WorkspacePermissions.PAYMENTS_EXECUTE);

  const [phase, setPhase] = useState<Phase>("setup");
  const [setupStep, setSetupStep] = useState<SetupStep>("agent");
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
  const outcomeRef = useRef<HTMLDivElement>(null);
  const policy = policies.at(-1);
  const latest = evidence ? latestDemoEvidence(history, evidence.id) : undefined;
  const historical = Boolean(evidence && latest && evidence !== latest);

  function focusHeading() {
    requestAnimationFrame(() => heading.current?.focus());
  }

  function enterSetup(step: SetupStep = "agent") {
    setError("");
    setPhase("setup");
    setSetupStep(step);
    focusHeading();
  }

  function enterTry(options?: { clearEvidence?: boolean }) {
    setError("");
    setPhase("try");
    if (options?.clearEvidence) setEvidence(null);
    focusHeading();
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
    enterSetup("agent");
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
      enterSetup("policy");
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
      throw new Error(
        "The daily budget must be at least the per-transaction limit, or no payment at the limit could ever pass.",
      );
    }
    setBusy(true);
    try {
      const created = await api.createPolicy(
        agentId,
        buildLivePolicyRules(limit, threshold, dailyBudget),
      );
      const next = createDemoPolicy(created.version, limit, threshold);
      setPolicies((previous) => [...previous, next]);
      enterTry({ clearEvidence: true });
    } finally {
      setBusy(false);
    }
  }

  async function captureLive() {
    if (environment !== "ready") throw new Error("Restore the environment before submitting.");
    if (!agentId) throw new Error("Pick an agent first.");
    if (!live) throw new Error("API is not configured.");
    // Local policy draft is optional: roles without policies:write reuse the agent’s active API policy.
    const amountBaseUnits = displayToBaseUnits(amount.trim());
    const providerId = providerSlug(provider, verified);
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
        verified,
        policyLimits: policy
          ? {
              limitCents: policy.limitCents,
              thresholdCents: policy.thresholdCents,
            }
          : undefined,
      });
      setEvidence(snapshot);
      setHistory((previous) => [...previous, snapshot]);
      requestAnimationFrame(() =>
        outcomeRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }),
      );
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
    requestAnimationFrame(() =>
      outcomeRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }),
    );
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

  async function settleLive() {
    if (!evidence) return;
    if (evidence !== latest) {
      setError("This snapshot is historical. Return to the latest decision before taking an action.");
      return;
    }
    setBusy(true);
    try {
      const tx = await api.settlePayment(evidence.id);
      const next = markLiveSettlement(evidence, tx.status);
      setEvidence(next);
      setHistory((previous) => [...previous, next]);
    } finally {
      setBusy(false);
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

  const setupTitle = setupStep === "agent" ? "Name the agent" : "Pin a policy";
  const tryTitle = evidence ? "Decision" : "Try an intent";

  return (
    <div className="space-y-5">
      <PageHeader
        title="Policy simulator"
        description={
          live
            ? "Set agent boundaries, then run a real preflight. Repeating an intent that was just paid, or can still be paid, is blocked as a duplicate. REVIEW rows also land on Approvals."
            : "Set agent boundaries, then try spend intents against them. No wallet or funds involved."
        }
        eyebrow={
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge tone={live ? "success" : "neutral"}>
              {live ? "Live API" : "Browser simulation"}
            </StatusBadge>
            <PhaseIndicator phase={phase} />
          </div>
        }
        actions={
          <Button variant="secondary" onClick={() => setResetConfirm(true)}>
            Reset
          </Button>
        }
      />

      <Notice tone="info">
        {live
          ? "Agents, policies, preflight, settlement and approve/reject decisions are saved. To see duplicate protection, run the same amount and provider again right after an ALLOW: the second request is blocked. Every request here is Data · USDC on Base Sepolia."
          : "Illustrative only — nothing leaves this page."}
      </Notice>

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

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(260px,300px)]">
        <div className="min-w-0 space-y-4">
          {phase === "setup" ? (
            <Card tone="featured" className="space-y-5 !p-5 sm:!p-7">
              <h2
                ref={heading}
                tabIndex={-1}
                className="font-display text-2xl font-semibold tracking-tight outline-none sm:text-3xl"
              >
                {setupTitle}
              </h2>
              {error ? <Notice tone="danger">{error}</Notice> : null}

              {setupStep === "agent" ? (
                <form
                  onSubmit={(event) =>
                    submit(event, () => {
                      if (!canWriteAgents) {
                        const existing = name.trim();
                        if (!existing) throw new Error("Enter an existing agent id.");
                        setAgent(existing);
                        setAgentId(existing);
                        enterSetup("policy");
                        return;
                      }
                      if (live) return createAgentLive();
                      if (!name.trim()) throw new Error("Give your demo agent a name.");
                      setAgent(name.trim());
                      enterSetup("policy");
                    })
                  }
                  className="space-y-5"
                >
                  {canWriteAgents ? (
                    <>
                      <p className="max-w-prose text-sm leading-relaxed text-brand-muted">
                        {live
                          ? "Creates a real agent in this workspace."
                          : "An assistant that will request spend under your rules. Demo only — no real account."}
                      </p>
                      <Field
                        label="Agent name"
                        value={name}
                        maxLength={60}
                        required
                        onChange={(event) => setName(event.target.value)}
                      />
                      <Button type="submit" disabled={busy}>
                        {live ? "Create agent →" : "Continue →"}
                      </Button>
                    </>
                  ) : (
                    <>
                      <Notice tone="info">
                        Your demo role cannot create agents. Paste an existing agent id from the
                        Agents page.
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
              ) : (
                <form
                  className="space-y-5"
                  onSubmit={(event) =>
                    submit(event, () => {
                      if (!canWritePolicies) {
                        enterTry({ clearEvidence: true });
                        return;
                      }
                      if (live) return publishPolicyLive();
                      const next = createDemoPolicy(policies.length + 1, limit, threshold);
                      setPolicies((previous) => [...previous, next]);
                      enterTry({ clearEvidence: true });
                    })
                  }
                >
                  {!canWritePolicies ? (
                    <Notice tone="info">
                      Your demo role cannot publish policies. Continue to run preflight against the
                      agent’s active policy.
                    </Notice>
                  ) : null}
                  <p className="max-w-prose text-sm leading-relaxed text-brand-muted">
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
                  <p className="rounded-xl bg-brand-ice/50 p-3 text-sm text-brand-muted">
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
                      <Button
                        variant="secondary"
                        onClick={() => enterTry({ clearEvidence: true })}
                      >
                        Keep v{policy.version}
                      </Button>
                    ) : null}
                    <Button variant="secondary" onClick={() => enterSetup("agent")}>
                      Back
                    </Button>
                  </div>
                </form>
              )}
            </Card>
          ) : (
            <>
              <Card tone="featured" className="space-y-5 !p-5 sm:!p-7">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <h2
                    ref={heading}
                    tabIndex={-1}
                    className="font-display text-2xl font-semibold tracking-tight outline-none sm:text-3xl"
                  >
                    {tryTitle}
                  </h2>
                  {canWritePolicies ? (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setEvidence(null);
                        enterSetup("policy");
                      }}
                    >
                      New policy version
                    </Button>
                  ) : null}
                </div>
                {error ? <Notice tone="danger">{error}</Notice> : null}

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
                  <p className="max-w-prose text-sm text-brand-muted">
                    Propose a purchase
                    {policy
                      ? ` against policy v${policy.version}`
                      : " against the agent’s active policy"}
                    .
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2">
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
                  </div>
                  <CheckboxField
                    checked={verified}
                    onChange={(event) => setVerified(event.target.checked)}
                  >
                    Provider is verified
                    {live
                      ? " (untick to send an `_unverified` provider id)"
                      : " in this demonstration"}
                  </CheckboxField>

                  <div
                    role="group"
                    className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm"
                    aria-label="Example request presets"
                  >
                    <span className="text-brand-muted">Try an example:</span>
                    <button
                      type="button"
                      className="min-h-11 rounded-lg px-1 font-medium text-brand-indigo underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-indigo"
                      onClick={() => {
                        setAmount("10.00");
                        setVerified(true);
                      }}
                    >
                      10.00 · ALLOW
                    </button>
                    <button
                      type="button"
                      className="min-h-11 rounded-lg px-1 font-medium text-brand-indigo underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-indigo"
                      onClick={() => {
                        setAmount("40.00");
                        setVerified(true);
                      }}
                    >
                      40.00 · REVIEW
                    </button>
                    <button
                      type="button"
                      className="min-h-11 rounded-lg px-1 font-medium text-brand-indigo underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-indigo"
                      onClick={() => setVerified(false)}
                    >
                      Unverified provider
                    </button>
                  </div>

                  {!live ? (
                    <SelectField
                      label="Demo environment"
                      value={environment}
                      onChange={(event) =>
                        setEnvironment(event.target.value as Environment)
                      }
                    >
                      <option value="ready">Ready · local evaluation</option>
                      <option value="denied">Preview permission denied</option>
                      <option value="unavailable">Preview dependency unavailable</option>
                    </SelectField>
                  ) : null}

                  {environment === "ready" ? (
                    <Button type="submit" disabled={busy || !canRunPreflight}>
                      {live ? "Run preflight →" : "Evaluate intent →"}
                    </Button>
                  ) : (
                    <StatePanel
                      kind={environment === "denied" ? "denied" : "error"}
                      title={
                        environment === "denied"
                          ? "Demo role cannot submit"
                          : "Demo dependency unavailable"
                      }
                      actions={
                        <Button
                          variant="secondary"
                          onClick={() => setEnvironment("ready")}
                        >
                          Restore ready environment
                        </Button>
                      }
                    >
                      This is a selected failure preview. No request was evaluated.
                    </StatePanel>
                  )}
                </form>
              </Card>

              {evidence ? (
                <Card className="space-y-5 !p-5 sm:!p-7">
                  <div ref={outcomeRef}>
                    <DecisionStep
                      evidence={evidence}
                      live={live}
                      busy={busy}
                      canDecide={canDecide}
                      canSettle={canSettle}
                      historical={historical}
                      onReview={reviewDecision}
                      onSettle={() => {
                        void settleLive().catch((cause) =>
                          setError(describePreflightError(cause, "Settle failed.")),
                        );
                      }}
                      onPreviewSettlement={record}
                      onTryAnother={() => {
                        setEvidence(null);
                        focusHeading();
                      }}
                      onNewPolicyVersion={
                        canWritePolicies
                          ? () => {
                              setEvidence(null);
                              enterSetup("policy");
                            }
                          : undefined
                      }
                      onReturnToLatest={
                        latest
                          ? () => {
                              setEvidence(latest);
                            }
                          : undefined
                      }
                    />
                  </div>
                </Card>
              ) : null}
            </>
          )}
        </div>

        <PreflightSidebar
          agent={agent}
          agentId={agentId}
          policies={policies}
          history={history}
          activeEvidenceId={evidence?.id}
          onOpenSnapshot={(item) => {
            setEvidence(item);
            if (phase !== "try") enterTry();
            else focusHeading();
            requestAnimationFrame(() =>
              outcomeRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }),
            );
          }}
        />
      </div>
    </div>
  );
}
