"use client";

import { useState } from "react";

const stages = [
  { title: "Request a service", actor: "AI agent", detail: "An agent requests a paid API, dataset or compute service. The request specifies the provider, amount, asset and network.", line: "ResearchBot → Market snapshot", fact: "Payment intent · 0.25 test USDC", result: "A request is not permission to pay." },
  { title: "Verify authority", actor: "Identity & workspace", detail: "Aegora checks that the agent belongs to the workspace, is active and has delegated spending authority.", line: "ResearchBot / active", fact: "Workspace identity + bounded test wallet", result: "Paused or revoked agents cannot proceed." },
  { title: "Check the boundaries", actor: "Policy, trust & risk", detail: "The active policy version, provider verification, spending limits and deterministic risk checks are evaluated together.", line: "Policy v3 / provider verified", fact: "Budget · limits · replay and velocity checks", result: "The backend evaluates the actual financial rules." },
  { title: "Resolve the decision", actor: "Governance", detail: "A request is allowed, held for human approval or blocked. A review state never grants permission to settle.", line: "ALLOW / REVIEW / BLOCK", fact: "A decision with explicit reason codes", result: "A person decides when policy requires it." },
  { title: "Proceed if authorized", actor: "Payment adapter", detail: "Only an authorized request can enter the sandbox or testnet payment flow. Failed or uncertain outcomes need reconciliation before a retry.", line: "Authorized → x402 payment flow", fact: "Governed test-token settlement", result: "Authorization and settlement are separate events." },
  { title: "Keep the evidence", actor: "Audit trail", detail: "The request, pinned policy version, reasons and settlement outcome form a traceable record. On-chain commitments support later verification.", line: "Request → decision → settlement", fact: "Policy version + outcome + evidence references", result: "An auditor can reconstruct why a payment happened." },
];

export function GovernanceStory() {
  const [active, setActive] = useState(0);
  const stage = stages[active];
  return (
    <section id="how-it-works" className="landing-section governance-story" aria-labelledby="workflow-title">
      <div className="landing-section-heading"><h2 id="workflow-title">From intent<br />to accountable action.</h2><p>Six steps. One clear boundary: agents may ask, but organizational policy decides.</p></div>
      <div className="governance-flow">
        <ol className="flow-steps" aria-label="Governance workflow">
          {stages.map((item, index) => <li key={item.title}><button type="button" aria-pressed={active === index} aria-controls="flow-detail" onClick={() => setActive(index)}><span className="flow-step-number">{String(index + 1).padStart(2, "0")}</span><span>{item.title}</span><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m9 6 6 6-6 6" stroke="currentColor" strokeWidth="1.5" /></svg></button></li>)}
        </ol>
        <div className="flow-detail" id="flow-detail" aria-live="polite" aria-atomic="true">
          <div className="flow-detail-top"><span>{stage.actor}</span><span>Step {active + 1} of 6</span></div>
          <svg className="flow-diagram" viewBox="0 0 540 110" role="img" aria-label={`${stage.actor} is the current step between request and evidence`}>
            <path d="M56 55h428" stroke="currentColor" strokeOpacity=".25" />
            {stages.map((item, index) => <g key={item.title}><circle cx={56 + index * 85.6} cy="55" r={index === active ? 22 : 8} fill={index === active ? "#cab2f6" : "#28345b"} stroke={index <= active ? "#cab2f6" : "#526492"} />{index === active && <text x={56 + index * 85.6} y="60" textAnchor="middle" fill="#101638" fontSize="14">{index + 1}</text>}</g>)}
          </svg>
          <h3>{stage.line}</h3><p>{stage.detail}</p><div className="flow-fact">{stage.fact}</div><p className="flow-consequence">{stage.result}</p>
          <button className="landing-text-button" type="button" onClick={() => setActive((active + 1) % stages.length)}>{active === 5 ? "Start again" : "Next step"}<span aria-hidden="true"> →</span></button>
        </div>
      </div>
    </section>
  );
}
