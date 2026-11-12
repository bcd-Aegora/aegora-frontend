"use client";

import Link from "next/link";
import { useState } from "react";
import { INITIAL_AGENTS } from "@/features/agents/mockAgents";
import { INITIAL_POLICIES } from "@/features/policies/mockPolicies";
import { INITIAL_TRANSACTIONS } from "@/features/transactions/mockTransactions";
import { INITIAL_SERVICES } from "@/features/providers/mockProviders";
import { DecisionBadge } from "@/components/ui/DecisionBadge";

const views = [
  {
    id: "agents",
    title: "Agent management",
    href: "/agents",
    description: "See who can spend. Pause or revoke when needed.",
  },
  {
    id: "policies",
    title: "Spending policies",
    href: "/policies",
    description: "Set limits and review lines. Every change keeps a version.",
  },
  {
    id: "approvals",
    title: "Approval queue",
    href: "/approvals",
    description: "Review amount, seller, and consequence in one place.",
  },
  {
    id: "trust",
    title: "Provider reliability",
    href: "/services",
    description: "Check who you’re paying before the money moves.",
  },
  {
    id: "transactions",
    title: "Transaction history",
    href: "/transactions",
    description: "Follow a request from decision to outcome.",
  },
  {
    id: "evidence",
    title: "Audit evidence",
    href: "/transactions",
    description: "Replay the policy version, reasons, and result.",
  },
] as const;

function StatusChip({ value }: { value: string }) {
  const tone = /ACTIVE|VERIFIED|ALLOW/i.test(value)
    ? "ok"
    : /PAUSED|REVIEW|AWAITING|PENDING/i.test(value)
      ? "warn"
      : /REVOKED|BLOCK|FAILED/i.test(value)
        ? "bad"
        : "neutral";
  return (
    <span className="preview-status" data-tone={tone}>
      {value}
    </span>
  );
}

export function ProductPreview() {
  const [active, setActive] = useState<(typeof views)[number]>(views[0]);
  const policy = INITIAL_POLICIES[0].versions[0];
  const rows =
    active.id === "agents"
      ? INITIAL_AGENTS.map((agent) => [agent.name, agent.network, agent.status])
      : active.id === "trust"
        ? INITIAL_SERVICES.slice(0, 4).map((service) => [
            service.providerName,
            service.name,
            service.verification,
          ])
        : [];

  return (
    <section className="landing-section product-showcase" id="product" aria-labelledby="product-title">
      <div className="landing-section-heading">
        <div>
          <p className="landing-eyebrow">02 · Console preview</p>
          <h2 id="product-title">
            See the workspace.
            <br />
            <span>Pick a screen.</span>
          </h2>
        </div>
        <p>Browse the console areas people use to govern autonomous spending.</p>
      </div>

      <div className="showcase-layout">
        <div className="showcase-nav" aria-label="Product preview screens">
          <p className="showcase-nav-label">Screens</p>
          {views.map((view, index) => (
            <button
              type="button"
              key={view.id}
              aria-pressed={active.id === view.id}
              aria-controls="product-preview"
              onClick={() => setActive(view)}
            >
              <span className="showcase-index" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="showcase-label">{view.title}</span>
            </button>
          ))}
          <div className="showcase-aside">
            <p>{active.description}</p>
            <Link className="landing-text-button" href={active.href}>
              Open {active.title.toLowerCase()} →
            </Link>
          </div>
        </div>

        <div className="product-window" id="product-preview" aria-live="polite">
          <div className="product-window-bar">
            <span className="preview-brand">aegora</span>
            <span className="preview-workspace">Demo workspace / Base Sepolia</span>
            <span className="preview-live">Sample</span>
          </div>

          <div className="product-window-content">
            <div className="preview-title">
              <h3>{active.title}</h3>
              <span className="landing-tag">Sample data</span>
            </div>

            {rows.length > 0 ? (
              <div className="preview-table-wrap">
                <table>
                  <caption className="sr-only">Illustrative {active.title.toLowerCase()}</caption>
                  <thead>
                    <tr>
                      <th>{active.id === "agents" ? "Agent" : "Provider"}</th>
                      <th>{active.id === "agents" ? "Network" : "Service"}</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, index) => (
                      <tr key={index}>
                        {row.map((value, col) => (
                          <td key={col}>{col === 2 ? <StatusChip value={value} /> : value}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}

            {active.id === "policies" ? (
              <>
                <p className="preview-policy-owner">
                  ResearchBot <span>Active · Version {policy.version}</span>
                </p>
                <dl className="preview-policy-rules">
                  <div>
                    <dt>Daily budget</dt>
                    <dd>
                      {policy.rules.dailyBudget} <small>test USDC</small>
                    </dd>
                  </div>
                  <div>
                    <dt>Per-payment maximum</dt>
                    <dd>
                      {policy.rules.perTxMax} <small>test USDC</small>
                    </dd>
                  </div>
                  <div>
                    <dt>Human review above</dt>
                    <dd>
                      {policy.rules.approvalThreshold} <small>test USDC</small>
                    </dd>
                  </div>
                  <div>
                    <dt>Provider restriction</dt>
                    <dd>{policy.rules.providerRule}</dd>
                  </div>
                </dl>
                <p className="preview-footnote">
                  Immutable versions preserve the context of earlier decisions.
                </p>
              </>
            ) : null}

            {active.id === "transactions" || active.id === "approvals" ? (
              <div className="preview-table-wrap">
                <table>
                  <caption className="sr-only">Illustrative {active.title.toLowerCase()}</caption>
                  <thead>
                    <tr>
                      <th>Provider</th>
                      <th>Amount</th>
                      <th>Decision</th>
                    </tr>
                  </thead>
                  <tbody>
                    {INITIAL_TRANSACTIONS.filter(
                      (tx) => active.id !== "approvals" || tx.outcome === "AWAITING_APPROVAL",
                    )
                      .slice(0, 4)
                      .map((tx) => (
                        <tr key={tx.id}>
                          <td>
                            {tx.providerName}
                            <small>{tx.serviceName}</small>
                          </td>
                          <td>
                            {tx.amount} <small>test USDC</small>
                          </td>
                          <td>
                            <DecisionBadge decision={tx.decision} />
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            ) : null}

            {active.id === "evidence" ? (
              <ol className="preview-evidence">
                <li>
                  <span className="preview-evidence-dot" />
                  <div>
                    <strong>Request received</strong>
                    <p>ResearchBot → {INITIAL_TRANSACTIONS[0].providerName}</p>
                  </div>
                  <span>Sample</span>
                </li>
                <li>
                  <span className="preview-evidence-dot" />
                  <div>
                    <strong>Policy v{INITIAL_TRANSACTIONS[0].policyVersion} evaluated</strong>
                    <p>Provider not verified · Per-payment limit exceeded</p>
                  </div>
                  <DecisionBadge decision="BLOCK" />
                </li>
                <li>
                  <span className="preview-evidence-dot" />
                  <div>
                    <strong>Settlement refused</strong>
                    <p>No payment permitted. Reasons retained for review.</p>
                  </div>
                </li>
              </ol>
            ) : null}

            <div className="preview-bottom">
              <span>Illustrative console data</span>
              <span>No live payments or blockchain receipts</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
