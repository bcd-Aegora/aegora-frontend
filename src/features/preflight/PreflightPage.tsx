"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button, Card, DecisionBadge, Field, Notice, PageHeader, StatePanel } from "@/components/ui";
import { EvidencePanel } from "./EvidencePanel";
import { createDemoEvidence, createDemoPolicy, demoMoney, latestDemoEvidence, parseDemoAmount, previewDemoSettlement, PUBLIC_DECISION, reviewDemoEvidence, type DemoEvidence, type DemoPolicy, type SettlementPreview } from "./simulator";

const STEPS = ["Create agent", "Set policy", "Submit intent", "Read decision", "Inspect evidence"];
type Environment = "ready" | "denied" | "unavailable";
const SELECT = "min-h-11 w-full rounded-xl border border-brand-indigo/15 bg-white px-3 text-sm";

export function PreflightPage() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("Research assistant");
  const [agent, setAgent] = useState("");
  const [limit, setLimit] = useState("100.00");
  const [threshold, setThreshold] = useState("25.00");
  const [policies, setPolicies] = useState<DemoPolicy[]>([]);
  const [amount, setAmount] = useState("40.00");
  const [provider, setProvider] = useState("Atlas Research · demo provider");
  const [verified, setVerified] = useState(true);
  const [evidence, setEvidence] = useState<DemoEvidence | null>(null);
  const [history, setHistory] = useState<DemoEvidence[]>([]);
  const [error, setError] = useState("");
  const [environment, setEnvironment] = useState<Environment>("ready");
  const [resetConfirm, setResetConfirm] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const policy = policies.at(-1);
  const latest = evidence ? latestDemoEvidence(history, evidence.id) : undefined;

  function go(next: number) {
    setError(""); setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  }
  function submit(event: FormEvent, action: () => void) {
    event.preventDefault(); setError("");
    try { action(); } catch (cause) { setError(cause instanceof Error ? cause.message : "Check your demonstration inputs."); }
  }
  function reset() {
    setAgent(""); setName("Research assistant"); setPolicies([]); setEvidence(null); setHistory([]);
    setLimit("100.00"); setThreshold("25.00"); setAmount("40.00"); setProvider("Atlas Research · demo provider");
    setVerified(true); setEnvironment("ready"); setResetConfirm(false); go(0);
  }
  function capture() {
    if (environment !== "ready") throw new Error("Restore the demo environment before submitting.");
    if (!policy) throw new Error("Save a policy version first.");
    const snapshot = createDemoEvidence(agent, policy, { amountCents: parseDemoAmount(amount), provider: provider.trim(), verified }, `demo-${history.length + 1}`, new Date().toISOString());
    setEvidence(snapshot); setHistory(previous => [...previous, snapshot]); go(3);
  }
  function record(next: DemoEvidence) {
    if (evidence !== latest) {
      setError("This snapshot is historical. Return to the latest decision before taking an action.");
      return;
    }
    setEvidence(next);
    // Append state snapshots: the original evaluation is never rewritten.
    setHistory(previous => [...previous, next]);
  }

  return <div className="space-y-6">
    <PageHeader title="Give an agent boundaries." description="Create an agent, pin a policy, and follow one spending request all the way to its evidence in this browser simulation." actions={<Button variant="secondary" onClick={() => setResetConfirm(true)}>Reset demo</Button>} />
    <Notice>No wallet, API, or payment network is connected. Everything here is illustrative and lives in this page only; leaving or refreshing clears it. Real authorization belongs on the server.</Notice>
    {resetConfirm && <Card tone="attention" className="space-y-3"><p className="font-semibold">Clear this entire demo?</p><p className="text-sm text-brand-muted">This removes the agent, all policy versions, and captured evidence from this page.</p><div className="flex flex-wrap gap-2"><Button variant="danger" onClick={reset}>Clear and restart</Button><Button variant="secondary" onClick={() => setResetConfirm(false)}>Keep working</Button></div></Card>}
    <ol aria-label="Guided demo progress" className="grid grid-cols-2 gap-2 sm:grid-cols-5">{STEPS.map((label, index) => <li key={label} aria-current={step === index ? "step" : undefined} className={`rounded-xl border px-3 py-3 text-sm ${step === index ? "border-brand-indigo bg-brand-indigo text-white shadow-[0_10px_22px_-14px_#192b7870]" : "border-[#d9dff4] bg-white/80 text-[#2f3f78]"}`}><span className="mb-1 block text-xs opacity-75">0{index + 1}{index < step ? " · complete" : ""}</span>{label}</li>)}</ol>
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-4">
        <Card tone="featured" className="space-y-5 !p-5 sm:!p-7">
          <h2 ref={heading} tabIndex={-1} className="text-2xl outline-none sm:text-3xl"><span className="text-brand-muted">{step + 1}.</span> {STEPS[step]}</h2>
          {error && <Notice tone="danger">{error}</Notice>}
          {step === 0 && <form onSubmit={event => submit(event, () => { if (!name.trim()) throw new Error("Give your demo agent a name."); setAgent(name.trim()); go(1); })} className="space-y-5"><p className="text-sm leading-relaxed text-brand-muted">Imagine an assistant purchasing research on your behalf. First, give it an identity. This does not create a real account or signing key.</p><Field label="Agent name" value={name} maxLength={60} required onChange={event => setName(event.target.value)} hint="A descriptive name helps a reviewer understand who made the request." /><Button type="submit">Create demo agent →</Button></form>}
          {step === 1 && <form className="space-y-5" onSubmit={event => submit(event, () => { const next = createDemoPolicy(policies.length + 1, limit, threshold); setPolicies(previous => [...previous, next]); go(2); })}><p className="text-sm leading-relaxed text-brand-muted">A saved version cannot be edited. Each change creates a new version, and earlier requests retain the rules they were evaluated against.</p><div className="grid gap-4 sm:grid-cols-2"><Field label="Transaction limit · Demo USDC" inputMode="decimal" required value={limit} onChange={event => setLimit(event.target.value)} hint="Amounts above this limit are blocked." /><Field label="Human-review threshold · Demo USDC" inputMode="decimal" required value={threshold} onChange={event => setThreshold(event.target.value)} hint="Amounts above this threshold require review." /></div><p className="rounded-xl bg-brand-ice/50 p-3 text-sm">Fixed demo rule: only verified providers. Asset: Demo USDC. Network: Base Sepolia (illustrative). Threshold equality is allowed; limit equality is not a block.</p><div className="flex flex-wrap gap-2"><Button type="submit">Save policy v{policies.length + 1} →</Button>{policy && <Button variant="secondary" onClick={() => go(2)}>Keep v{policy.version}</Button>}</div></form>}
          {step === 2 && <form className="space-y-5" onSubmit={event => submit(event, capture)}><p className="text-sm text-brand-muted">Submit a proposed purchase against policy v{policy?.version}. The example checks provider verification, the transaction limit, and the review threshold only.</p><Field label="Requested amount · Demo USDC" inputMode="decimal" required value={amount} onChange={event => setAmount(event.target.value)} /><Field label="Provider name" value={provider} maxLength={80} required onChange={event => setProvider(event.target.value)} /><label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={verified} onChange={event => setVerified(event.target.checked)} className="h-4 w-4 accent-brand-indigo" />Provider is verified in this demonstration</label><div className="flex flex-wrap gap-2" aria-label="Example request presets"><Button variant="secondary" onClick={() => { setAmount("10.00"); setVerified(true); }}>Try 10.00 · verified</Button><Button variant="secondary" onClick={() => { setAmount("40.00"); setVerified(true); }}>Try 40.00 · verified</Button><Button variant="secondary" onClick={() => setVerified(false)}>Try unverified provider</Button></div><p className="text-xs text-brand-muted">Presets change inputs only. Your saved policy determines the outcome.</p><label className="grid gap-2 text-sm font-semibold">Demo environment<select className={SELECT} value={environment} onChange={event => setEnvironment(event.target.value as Environment)}><option value="ready">Ready · local evaluation</option><option value="denied">Preview permission denied</option><option value="unavailable">Preview dependency unavailable</option></select></label>{environment === "ready" ? <div className="flex flex-wrap gap-2"><Button type="submit">Evaluate demo intent →</Button><Button variant="secondary" onClick={() => go(1)}>Create a new policy version</Button></div> : <StatePanel kind={environment === "denied" ? "denied" : "error"} title={environment === "denied" ? "Demo role cannot submit" : "Demo dependency unavailable"} actions={<Button variant="secondary" onClick={() => setEnvironment("ready")}>Restore ready environment</Button>}>This is a selected failure preview. No request was evaluated, and no funds moved. Restore the environment before submitting.</StatePanel>}</form>}
          {step === 3 && evidence && <div className="space-y-5"><div className="flex flex-wrap items-center gap-3"><DecisionBadge decision={evidence.decision} /><span className="text-sm font-semibold">{PUBLIC_DECISION[evidence.decision]}</span></div><p className="text-xl">{demoMoney(evidence.intent.amountCents)} <span className="text-sm text-brand-muted">Demo USDC · {evidence.intent.provider}</span></p><ul className="space-y-2 text-sm">{evidence.reasons.map(reason => <li key={reason} className="break-words">{reason}</li>)}</ul>{evidence.decision === "REVIEW" && <Card tone="attention" className="space-y-3"><h3 className="text-lg">A person must decide.</h3><p className="text-sm text-brand-muted">Act as the human reviewer in this demo. Approval records your choice but does not change REVIEW into ALLOW or start settlement.</p>{evidence.review === "AWAITING_HUMAN" ? <div className="flex flex-wrap gap-2"><Button onClick={() => record(reviewDemoEvidence(evidence, true))}>Approve in demo</Button><Button variant="danger" onClick={() => record(reviewDemoEvidence(evidence, false))}>Reject in demo</Button></div> : <Notice>{evidence.review === "DEMO_APPROVED" ? "Human demo approval recorded. Settlement remains not started." : "Human demo rejection recorded. Settlement remains not started."}</Notice>}</Card>}{evidence.decision === "BLOCK" && <Notice tone="danger">The request stops here. A blocked request cannot enter settlement.</Notice>}{evidence.decision === "ALLOW" && <div className="space-y-3"><Notice tone="success">The illustrative checks passed. No transaction has been submitted.</Notice><label className="grid gap-2 text-sm font-semibold">Optional settlement-state preview<select className={SELECT} value={evidence.settlement} onChange={event => record(previewDemoSettlement(evidence, event.target.value as SettlementPreview))}><option value="NOT_STARTED">Not started</option><option value="PENDING">Pending · wait for confirmation</option><option value="FAILED">Failed · inspect the failure</option><option value="UNCERTAIN">Uncertain · reconcile before another attempt</option></select></label><p className="text-sm text-brand-muted">{evidence.settlement === "UNCERTAIN" ? "An unknown outcome must be reconciled before any new attempt; blindly retrying could pay twice." : evidence.settlement === "FAILED" ? "A failed outcome needs investigation and an explicit next action." : evidence.settlement === "PENDING" ? "Pending is not confirmed settlement. Wait for authoritative confirmation." : "Choose a state to inspect an operational example."} These previews never send or retry a transaction.</p></div>}<Button onClick={() => go(4)}>Inspect evidence →</Button></div>}
          {step === 4 && evidence && <div className="space-y-4"><p className="text-sm text-brand-muted">The record below pins the agent, provider, amount, policy version, decision, and any explicit demo review. New policies cannot rewrite it.</p><Notice>{evidence !== latest ? "Historical snapshot · read only. Return to the decision to resume the latest state of this request." : "Latest snapshot for this request. Return to the decision to continue any pending human review."}</Notice><div className="flex flex-wrap gap-2"><Button onClick={() => { if (latest) { setEvidence(latest); go(3); } }}>Return to latest decision</Button><Button variant="secondary" onClick={() => go(2)}>Try another intent</Button><Button variant="secondary" onClick={() => go(1)}>Create next policy version</Button></div></div>}
        </Card>
        {step === 4 && evidence && <EvidencePanel evidence={evidence} />}
      </div>
      <aside className="space-y-4" aria-label="Demo context and history"><Card className="space-y-4"><p className="text-xs font-semibold uppercase tracking-widest text-brand-muted">Your working context</p><h2 className="break-words text-xl">{agent || "No agent yet"}</h2><p className="text-sm text-brand-muted">{policy ? `Active policy v${policy.version}` : "No saved policy"}</p>{policy && <dl className="space-y-3 text-sm"><div><dt className="text-brand-muted">Per-request limit</dt><dd className="font-semibold">{demoMoney(policy.limitCents)} Demo USDC</dd></div><div><dt className="text-brand-muted">Human review above</dt><dd className="font-semibold">{demoMoney(policy.thresholdCents)} Demo USDC</dd></div><div><dt className="text-brand-muted">Provider requirement</dt><dd>Demo verification required</dd></div></dl>}</Card><Card className="space-y-3"><h2 className="text-lg">Policy versions</h2>{policies.length ? <ol className="space-y-3 text-sm">{policies.map(item => <li key={item.version} className="border-t border-brand-indigo/10 pt-3"><strong>v{item.version}</strong> · {item === policy ? "Active" : "Superseded"}<p className="mt-1 text-xs text-brand-muted">Limit {demoMoney(item.limitCents)} / review above {demoMoney(item.thresholdCents)}</p></li>)}</ol> : <p className="text-sm text-brand-muted">Save your first policy to begin the version history.</p>}</Card><Card className="space-y-3"><h2 className="text-lg">Evidence snapshots</h2><p className="text-xs text-brand-muted">Evaluation and explicit review or preview changes append records. Earlier snapshots stay unchanged.</p>{history.length ? <ol className="max-h-72 space-y-2 overflow-auto">{history.map((item, index) => <li key={`${item.id}-${index}`}><button type="button" className="min-h-11 w-full rounded-lg border border-brand-indigo/10 p-2 text-left text-xs hover:bg-brand-ice/50 focus-visible:outline-2 focus-visible:outline-brand-indigo" onClick={() => { setEvidence(item); go(4); }}><span className="font-semibold">Snapshot {index + 1} · {item.decision}</span><span className="mt-1 block">Policy v{item.policy.version} · {demoMoney(item.intent.amountCents)} Demo USDC</span><span className="mt-1 block text-brand-muted">{item.review.replaceAll("_", " ")} · {item.settlement.replaceAll("_", " ")}</span></button></li>)}</ol> : <p className="text-sm text-brand-muted">Your first evaluated intent will appear here.</p>}</Card></aside>
    </div>
  </div>;
}
