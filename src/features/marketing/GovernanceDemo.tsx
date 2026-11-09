"use client";

import { useState } from "react";
import Link from "next/link";
import { illustrativeDecision, type IllustrativeInput } from "./illustrativeDecision";
import { DecisionBadge } from "@/components/ui/DecisionBadge";

const initial: IllustrativeInput = { amount: "25", limit: "100", threshold: "50", verified: true };

const presets = [
  { id: "allow", label: "Within policy", hint: "Auto-approves", value: initial },
  { id: "review", label: "Needs review", hint: "Human gate", value: { ...initial, amount: "75" } },
  { id: "block", label: "Unverified provider", hint: "Fails closed", value: { ...initial, verified: false } },
] as const;

export function GovernanceDemo() {
  const [input, setInput] = useState(initial);
  const [activePreset, setActivePreset] = useState<(typeof presets)[number]["id"] | "custom">("allow");
  const result = illustrativeDecision(input);

  const applyPreset = (preset: (typeof presets)[number]) => {
    setActivePreset(preset.id);
    setInput(preset.value);
  };

  const update = (field: keyof IllustrativeInput, value: string | boolean) => {
    setActivePreset("custom");
    setInput((current) => ({ ...current, [field]: value }));
  };

  return (
    <section id="playground" className="landing-section landing-demo" aria-labelledby="demo-title">
      <div className="landing-section-heading">
        <div>
          <p className="landing-eyebrow">Interactive policy lab</p>
          <h2 id="demo-title">
            Same agent.
            <br />
            <span>Different boundaries.</span>
          </h2>
        </div>
        <p>
          Change the request. Set the limits. Watch how a pinned policy flips the outcome before a
          payment can happen.
        </p>
      </div>

      <div className="decision-workbench">
        <div className="decision-inputs">
          <div className="workbench-heading">
            <h3>Try a payment request</h3>
            <span className="landing-tag">Simulation</span>
          </div>

          <div className="workbench-path" aria-label="Illustrative request path">
            <span>ResearchBot</span>
            <span aria-hidden="true">→</span>
            <span>Acme Data</span>
            <span className="workbench-path-meta">API access</span>
          </div>

          <div className="demo-presets" role="group" aria-label="Example payment scenarios">
            <span>Start with a scenario</span>
            {presets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                data-active={activePreset === preset.id}
                aria-pressed={activePreset === preset.id}
                onClick={() => applyPreset(preset)}
              >
                <strong>{preset.label}</strong>
                <small>{preset.hint}</small>
              </button>
            ))}
          </div>

          <div className="demo-fields">
            {(
              [
                ["amount", "Payment amount", "What the agent requests"],
                ["limit", "Spending limit", "Maximum per payment"],
                ["threshold", "Approval threshold", "Above this, a person reviews"],
              ] as const
            ).map(([key, label, hint]) => (
              <div className="demo-field" key={key}>
                <label htmlFor={`demo-${key}`}>
                  {label}
                  <small>{hint}</small>
                </label>
                <div className="demo-amount">
                  <input
                    id={`demo-${key}`}
                    inputMode="decimal"
                    value={input[key]}
                    onChange={(event) => update(key, event.target.value)}
                    aria-describedby="demo-validation"
                  />
                  <span>test USDC</span>
                </div>
              </div>
            ))}

            <label className="demo-verification" htmlFor="demo-verified" data-checked={input.verified}>
              <span>
                Verified provider
                <small>Identity checked in this example</small>
              </span>
              <span className="demo-switch" aria-hidden="true">
                <span />
              </span>
              <input
                id="demo-verified"
                type="checkbox"
                checked={input.verified}
                onChange={(event) => update("verified", event.target.checked)}
              />
            </label>
          </div>

          <button className="landing-text-button" type="button" onClick={() => applyPreset(presets[0])}>
            Reset example
          </button>
        </div>

        <div
          className="decision-output"
          data-decision={result.decision ?? "INVALID"}
          aria-live="polite"
          aria-atomic="true"
        >
          <div className="workbench-heading">
            <span>Illustrative decision</span>
            {result.decision ? <DecisionBadge decision={result.decision} /> : <span className="landing-tag">Check inputs</span>}
          </div>

          <div className="decision-symbol" aria-hidden="true">
            <svg viewBox="0 0 64 64" fill="none">
              <path
                d="M32 5 53 13v17c0 13-9 23-21 29C20 53 11 43 11 30V13L32 5Z"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              {result.decision === "ALLOW" ? (
                <path d="m22 31 7 7 14-16" stroke="currentColor" strokeWidth="2" />
              ) : result.decision === "REVIEW" ? (
                <path d="M27 24v16m10-16v16" stroke="currentColor" strokeWidth="2" />
              ) : (
                <path d="m25 25 14 14m0-14L25 39" stroke="currentColor" strokeWidth="2" />
              )}
            </svg>
          </div>

          <p className="decision-kicker">
            {result.decision === "ALLOW"
              ? "May proceed"
              : result.decision === "REVIEW"
                ? "Needs a person"
                : result.decision === "BLOCK"
                  ? "Stops here"
                  : "Fix the rules"}
          </p>
          <h3>{result.label}</h3>
          <ul id="demo-validation">
            {result.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
          <p className="decision-consequence">
            No funds move. This browser example checks only the rules shown; the backend governs real
            requests.
          </p>
        </div>
      </div>

      <div className="landing-underworkbench">
        <span>Illustrative test USDC · Base Sepolia · No wallet connected</span>
        <Link href="/preflight">
          Follow a request through to evidence <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </section>
  );
}
