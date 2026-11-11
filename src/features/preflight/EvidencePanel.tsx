import { Card, DecisionBadge } from "@/components/ui";
import { DECISION_META } from "@/lib/domain/decision";
import { demoMoney, type DemoEvidence } from "./simulator";

export function EvidencePanel({ evidence }: { evidence: DemoEvidence }) {
  const facts = [
    ["Agent", evidence.agent], ["Provider", `${evidence.intent.provider} · ${evidence.intent.verified ? "demo verified" : "unverified"}`],
    ["Amount", `${demoMoney(evidence.intent.amountCents)} ${evidence.asset}`], ["Network", evidence.network],
    ["Policy snapshot", `v${evidence.policy.version} · limit ${demoMoney(evidence.policy.limitCents)} · review above ${demoMoney(evidence.policy.thresholdCents)}`],
    ["Human review", evidence.review.replaceAll("_", " ")], ["Settlement preview", evidence.settlement.replaceAll("_", " ")],
    ["Captured", evidence.createdAt],
  ];
  return <Card className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-widest text-brand-muted">{evidence.simulation ? "Browser simulation" : "API decision"} · {evidence.id}</p><h2 className="mt-2 text-2xl">The decision, preserved.</h2></div><DecisionBadge decision={evidence.decision} /></div>
    <p className="text-sm text-brand-muted">{evidence.decision} ({DECISION_META[evidence.decision].label}) · {evidence.simulation ? "Educational local record — not signed evidence or proof of payment." : "Persisted by the Nest preflight API. Settlement is not wired yet."}</p>
    <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">{facts.map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-xs text-brand-muted">{label}</dt><dd className="mt-1 break-words text-sm font-medium">{value}</dd></div>)}</dl>
    <ul className="space-y-2 border-t border-brand-indigo/10 pt-4 text-sm">{evidence.reasons.map(reason => <li key={reason} className="break-words">{reason}</li>)}</ul>
    <details><summary className="cursor-pointer text-sm font-semibold text-brand-indigo">Inspect snapshot JSON</summary><pre className="mt-3 max-h-80 overflow-auto rounded-xl bg-brand-ice/50 p-3 text-xs" tabIndex={0}>{JSON.stringify(evidence, null, 2)}</pre></details>
  </Card>;
}
