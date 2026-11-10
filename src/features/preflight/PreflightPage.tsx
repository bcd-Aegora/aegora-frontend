"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import {
  Button,
  Card,
  DecisionBadge,
  Field,
  Notice,
  PageHeader,
  StatePanel,
  StatusBadge,
} from "@/components/ui";
import { ApiClient, ApiClientError } from "@/lib/api/client";
import type { ApiPolicyRules } from "@/lib/api/types";
import { DECISION_META } from "@/lib/domain/decision";
import { displayToBaseUnits } from "@/lib/money";
import { EvidencePanel } from "./EvidencePanel";
import { evidenceFromPreflight, markLiveReview } from "./liveEvidence";
import {
  createDemoEvidence,
  createDemoPolicy,
  demoMoney,
  latestDemoEvidence,
  parseDemoAmount,
  previewDemoSettlement,
  reviewDemoEvidence,
  type DemoEvidence,
  type DemoPolicy,
  type SettlementPreview,
} from "./simulator";

const STEPS = [
  "Create agent",
  "Set policy",
  "Submit intent",
  "Read decision",
  "Inspect evidence",
];
type Environment = "ready" | "denied" | "unavailable";
const SELECT = "min-h-11 w-full rounded-xl border border-brand-indigo/15 bg-white px-3 text-sm";

function providerSlug(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 48);
  return `prov_${slug || "demo"}`;
}

function buildLivePolicyRules(limit: string, threshold: string): ApiPolicyRules {
  const perTx = displayToBaseUnits(limit.trim());
  const review = displayToBaseUnits(threshold.trim());
  const daily = displayToBaseUnits(
    String(Math.max(Number.parseFloat(limit.trim()) * 10, Number.parseFloat(limit.trim()) || 0)),
  );
  return {
    dailyBudgetBaseUnits: daily === "0" ? perTx : daily,
    monthlyBudgetBaseUnits: null,
    perTransactionMaxBaseUnits: perTx,
    approvalThresholdBaseUnits: review,
    allowedAssets: ["USDC"],
    allowedNetworks: ["eip155:84532"],
    providerAllowlist: [],
    providerDenylist: [],
    allowedCategories: ["Data", "Search", "Reports"],
    velocityLimitPerHour: 20,
    activeFrom: null,
    expiresAt: null,
  };
}

export function PreflightPage({ workspaceId = "ws_demo" }: { workspaceId?: string }) {
  const api = useMemo(
    () =>
      new ApiClient({
        workspaceId,
        token: process.env.NEXT_PUBLIC_API_TOKEN ?? "dev",
      }),
    [workspaceId],
  );
  const live = api.isConfigured();

  const [step, setStep] = useState(0);
  const [name, setName] = useState("Research assistant");
  const [agent, setAgent] = useState("");
  const [agentId, setAgentId] = useState<string | null>(null);
  const [limit, setLimit] = useState("100.00");
  const [threshold, setThreshold] = useState("25.00");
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
    setError("");
    void (async () => {
      try {
        await action();
      } catch (cause) {
        setError(
          cause instanceof ApiClientError
            ? `${cause.message} (${cause.code})`
            : cause instanceof Error
              ? cause.message
              : "Check your inputs.",
        );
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
    setBusy(true);
    try {
      const created = await api.createPolicy(agentId, buildLivePolicyRules(limit, threshold));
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
    if (!agentId || !policy) throw new Error("Save a policy version first.");
    if (!live) throw new Error("API is not configured.");
    if (!verified) {
      throw new Error(
        "Live trust is stubbed as verified. Uncheck is demo-only — turn verification back on, or use local demo mode.",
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

  function record(next: DemoEvidence) {
    if (evidence !== latest) {
      setError("This snapshot is historical. Return to the latest decision before taking an action.");
      return;
    }
    setEvidence(next);
    setHistory((previous) => [...previous, next]);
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
      <ol aria-label="Guided demo progress" className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {STEPS.map((label, index) => (
          <li
            key={label}
            aria-current={step === index ? "step" : undefined}
            className={`rounded-xl border px-3 py-3 text-sm ${
              step === index
                ? "border-brand-indigo bg-brand-indigo text-white shadow-[0_10px_22px_-14px_#192b7870]"
                : "border-[#d9dff4] bg-white/80 text-[#2f3f78]"
            }`}
          >
            <span className="mb-1 block text-xs opacity-75">
              0{index + 1}
              {index < step ? " · complete" : ""}
            </span>
            {label}
          </li>
        ))}
      </ol>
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
                    if (live) return createAgentLive();
                    if (!name.trim()) throw new Error("Give your demo agent a name.");
                    setAgent(name.trim());
                    go(1);
                  })
                }
                className="space-y-5"
              >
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
              </form>
            )}

            {step === 1 && (
              <form
                className="space-y-5"
                onSubmit={(event) =>
                  submit(event, () => {
                    if (live) return publishPolicyLive();
                    const next = createDemoPolicy(policies.length + 1, limit, threshold);
                    setPolicies((previous) => [...previous, next]);
                    go(2);
                  })
                }
              >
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
                <p className="rounded-xl bg-brand-ice/50 p-3 text-sm">
                  {live
                    ? "Live rules: USDC · eip155:84532 · categories Data/Search/Reports · daily budget = 10× per-tx limit."
                    : "Fixed demo rule: only verified providers. Asset: Demo USDC. Network: Base Sepolia (illustrative)."}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" disabled={busy}>
                    Save policy v{policies.length + 1} →
                  </Button>
                  {policy && (
                    <Button variant="secondary" onClick={() => go(2)}>
                      Keep v{policy.version}
                    </Button>
                  )}
                </div>
              </form>
            )}

            {step === 2 && (
              <form
                className="space-y-5"
                onSubmit={(event) =>
                  submit(event, () => (live ? captureLive() : captureDemo()))
                }
              >
                <p className="text-sm text-brand-muted">
                  Submit a proposed purchase against policy v{policy?.version}.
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
                <label className="flex min-h-11 items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={verified}
                    onChange={(event) => setVerified(event.target.checked)}
                    className="h-4 w-4 accent-brand-indigo"
                    disabled={live}
                  />
                  Provider is verified{live ? " (live trust stub always verified)" : " in this demonstration"}
                </label>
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
                  <label className="grid gap-2 text-sm font-semibold">
                    Demo environment
                    <select
                      className={SELECT}
                      value={environment}
                      onChange={(event) => setEnvironment(event.target.value as Environment)}
                    >
                      <option value="ready">Ready · local evaluation</option>
                      <option value="denied">Preview permission denied</option>
                      <option value="unavailable">Preview dependency unavailable</option>
                    </select>
                  </label>
                ) : null}
                {environment === "ready" ? (
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" disabled={busy}>
                      {live ? "Run preflight →" : "Evaluate demo intent →"}
                    </Button>
                    <Button variant="secondary" onClick={() => go(1)}>
                      Create a new policy version
                    </Button>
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
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-3">
                  <DecisionBadge decision={evidence.decision} />
                  <span className="text-sm font-semibold">
                    {evidence.decision} · {DECISION_META[evidence.decision].label}
                  </span>
                  {!evidence.simulation ? (
                    <StatusBadge tone="success">API decision</StatusBadge>
                  ) : null}
                </div>
                <p className="text-xl">
                  {demoMoney(evidence.intent.amountCents)}{" "}
                  <span className="text-sm text-brand-muted">
                    {evidence.asset} · {evidence.intent.provider}
                  </span>
                </p>
                <ul className="space-y-2 text-sm">
                  {evidence.reasons.map((reason) => (
                    <li key={reason} className="break-words">
                      {reason}
                    </li>
                  ))}
                </ul>
                {evidence.decision === "REVIEW" && (
                  <Card tone="attention" className="space-y-3">
                    <h3 className="text-lg">A person must decide.</h3>
                    <p className="text-sm text-brand-muted">
                      {live
                        ? "This calls POST /v1/approvals/:id/approve|reject. The same row appears on the Approvals page."
                        : "Act as the human reviewer in this demo. Approval records your choice but does not change REVIEW into ALLOW or start settlement."}
                    </p>
                    {evidence.review === "AWAITING_HUMAN" ? (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          disabled={busy}
                          onClick={() =>
                            void (live
                              ? recordLiveReview(true).catch((cause) =>
                                  setError(
                                    cause instanceof Error ? cause.message : "Approve failed.",
                                  ),
                                )
                              : record(reviewDemoEvidence(evidence, true)))
                          }
                        >
                          Approve
                        </Button>
                        <Button
                          variant="danger"
                          disabled={busy}
                          onClick={() =>
                            void (live
                              ? recordLiveReview(false).catch((cause) =>
                                  setError(
                                    cause instanceof Error ? cause.message : "Reject failed.",
                                  ),
                                )
                              : record(reviewDemoEvidence(evidence, false)))
                          }
                        >
                          Reject
                        </Button>
                      </div>
                    ) : (
                      <Notice>
                        {evidence.review === "DEMO_APPROVED"
                          ? "Human approval recorded. Settlement remains not started."
                          : "Human rejection recorded. Settlement remains not started."}
                      </Notice>
                    )}
                  </Card>
                )}
                {evidence.decision === "BLOCK" && (
                  <Notice tone="danger">
                    The request stops here. A blocked request cannot enter settlement.
                  </Notice>
                )}
                {evidence.decision === "ALLOW" && (
                  <div className="space-y-3">
                    <Notice tone="success">
                      Policy checks passed. Settlement is not wired yet — no payment was submitted.
                    </Notice>
                    {evidence.simulation ? (
                      <label className="grid gap-2 text-sm font-semibold">
                        Optional settlement-state preview
                        <select
                          className={SELECT}
                          value={evidence.settlement}
                          onChange={(event) =>
                            record(
                              previewDemoSettlement(
                                evidence,
                                event.target.value as SettlementPreview,
                              ),
                            )
                          }
                        >
                          <option value="NOT_STARTED">Not started</option>
                          <option value="PENDING">Pending · wait for confirmation</option>
                          <option value="FAILED">Failed · inspect the failure</option>
                          <option value="UNCERTAIN">
                            Uncertain · reconcile before another attempt
                          </option>
                        </select>
                      </label>
                    ) : null}
                  </div>
                )}
                <Button onClick={() => go(4)}>Inspect evidence →</Button>
              </div>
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
        <aside className="space-y-4" aria-label="Context and history">
          <Card className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-muted">
              Your working context
            </p>
            <h2 className="break-words text-xl">{agent || "No agent yet"}</h2>
            <p className="text-sm text-brand-muted">
              {policy ? `Active policy v${policy.version}` : "No saved policy"}
              {agentId ? ` · ${agentId}` : ""}
            </p>
            {policy && (
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-brand-muted">Per-request limit</dt>
                  <dd className="font-semibold">{demoMoney(policy.limitCents)} USDC</dd>
                </div>
                <div>
                  <dt className="text-brand-muted">Human review above</dt>
                  <dd className="font-semibold">{demoMoney(policy.thresholdCents)} USDC</dd>
                </div>
              </dl>
            )}
          </Card>
          <Card className="space-y-3">
            <h2 className="text-lg">Policy versions</h2>
            {policies.length ? (
              <ol className="space-y-3 text-sm">
                {policies.map((item) => (
                  <li key={item.version} className="border-t border-brand-indigo/10 pt-3">
                    <strong>v{item.version}</strong> · {item === policy ? "Active" : "Superseded"}
                    <p className="mt-1 text-xs text-brand-muted">
                      Limit {demoMoney(item.limitCents)} / review above{" "}
                      {demoMoney(item.thresholdCents)}
                    </p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-brand-muted">Save your first policy to begin.</p>
            )}
          </Card>
          <Card className="space-y-3">
            <h2 className="text-lg">Evidence snapshots</h2>
            {history.length ? (
              <ol className="max-h-72 space-y-2 overflow-auto">
                {history.map((item, index) => (
                  <li key={`${item.id}-${index}`}>
                    <button
                      type="button"
                      className="min-h-11 w-full rounded-lg border border-brand-indigo/10 p-2 text-left text-xs hover:bg-brand-ice/50 focus-visible:outline-2 focus-visible:outline-brand-indigo"
                      onClick={() => {
                        setEvidence(item);
                        go(4);
                      }}
                    >
                      <span className="font-semibold">
                        Snapshot {index + 1} · {item.decision}
                        {!item.simulation ? " · API" : ""}
                      </span>
                      <span className="mt-1 block">
                        Policy v{item.policy.version} · {demoMoney(item.intent.amountCents)}{" "}
                        {item.asset}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-brand-muted">Your first evaluated intent will appear here.</p>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
