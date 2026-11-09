"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { illustrativeDecision, type IllustrativeInput } from "./illustrativeDecision";
import { DecisionBadge } from "@/components/ui/DecisionBadge";

const initial: IllustrativeInput = { amount: "25", limit: "100", threshold: "50", verified: true };

const presets = [
  { id: "allow", label: "Allow", hint: "Small · trusted", value: initial, tone: "ok" },
  { id: "review", label: "Review", hint: "Bigger amount", value: { ...initial, amount: "75" }, tone: "warn" },
  { id: "block", label: "Block", hint: "Untrusted seller", value: { ...initial, verified: false }, tone: "bad" },
] as const;

const nextStep = {
  ALLOW: { label: "Would proceed", detail: "Payment could continue" },
  REVIEW: { label: "Hold for a person", detail: "No payment yet" },
  BLOCK: { label: "Stopped", detail: "No payment allowed" },
  INVALID: { label: "Can’t decide", detail: "Fix the numbers first" },
} as const;

function toCents(value: string) {
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(value)) return null;
  return Math.round(Number(value) * 100);
}

function buildChecks(input: IllustrativeInput) {
  const amount = toCents(input.amount);
  const limit = toCents(input.limit);
  const threshold = toCents(input.threshold);
  if (amount == null || limit == null || threshold == null || amount <= 0 || limit <= 0) {
    return [{ ok: false as const, label: "Valid numbers" }];
  }
  return [
    {
      ok: amount <= limit,
      label: amount <= limit ? `Under max ($${input.limit})` : `Over max ($${input.limit})`,
    },
    {
      ok: input.verified,
      label: input.verified ? "Seller trusted" : "Seller not trusted",
    },
    {
      ok: amount <= threshold,
      label: amount <= threshold ? `Under review line ($${input.threshold})` : `Over review line ($${input.threshold})`,
    },
  ];
}

export function GovernanceDemo() {
  const [input, setInput] = useState(initial);
  const [activePreset, setActivePreset] = useState<(typeof presets)[number]["id"] | "custom">("allow");
  const result = illustrativeDecision(input);
  const outcomeKey = result.decision ?? "INVALID";
  const [flash, setFlash] = useState(0);
  const checks = useMemo(() => buildChecks(input), [input]);
  const next = nextStep[outcomeKey];

  useEffect(() => {
    setFlash((value) => value + 1);
  }, [outcomeKey]);

  const meter = useMemo(() => {
    const amount = toCents(input.amount);
    const limit = toCents(input.limit);
    const threshold = toCents(input.threshold);
    if (amount == null || limit == null || threshold == null || limit <= 0) return null;
    const max = Math.max(limit, amount, threshold, 1);
    return {
      amountPct: Math.min(100, (amount / max) * 100),
      limitPct: Math.min(100, (limit / max) * 100),
      thresholdPct: Math.min(100, (threshold / max) * 100),
    };
  }, [input]);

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
          <p className="landing-eyebrow">01 · Try a request</p>
          <h2 id="demo-title">
            Change a rule.
            <br />
            <span>See the decision.</span>
          </h2>
        </div>
        <p>An agent asks to pay. Your limits decide Allow, Review, or Block — instantly.</p>
      </div>

      <div className="decision-workbench" data-tilt>
        <div className="decision-inputs">
          <div className="workbench-heading">
            <h3>The request</h3>
            <span className="landing-tag">Demo only</span>
          </div>

          <div className="workbench-path" aria-label="Who is paying whom">
            <span className="workbench-chip">ResearchBot</span>
            <span aria-hidden="true">pays</span>
            <span className="workbench-chip">Acme Data</span>
          </div>

          <div className="demo-presets" role="group" aria-label="Try an example">
            <span>Try an example</span>
            {presets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                data-active={activePreset === preset.id}
                data-tone={preset.tone}
                aria-pressed={activePreset === preset.id}
                onClick={() => applyPreset(preset)}
              >
                <strong>{preset.label}</strong>
                <small>{preset.hint}</small>
              </button>
            ))}
          </div>

          <div className="demo-fields">
            <p className="demo-fields-label">Or edit the rules</p>
            {(
              [
                ["amount", "Amount asked"],
                ["limit", "Max allowed"],
                ["threshold", "Ask a person above"],
              ] as const
            ).map(([key, label]) => (
              <div className="demo-field" key={key}>
                <label htmlFor={`demo-${key}`}>{label}</label>
                <div className="demo-amount">
                  <input
                    id={`demo-${key}`}
                    inputMode="decimal"
                    value={input[key]}
                    onChange={(event) => update(key, event.target.value)}
                    aria-describedby="demo-validation"
                  />
                  <span>USDC</span>
                </div>
              </div>
            ))}

            <label className="demo-verification" htmlFor="demo-verified" data-checked={input.verified}>
              <span>Trusted seller</span>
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

          {meter ? (
            <div className="demo-meter" aria-hidden="true">
              <div className="demo-meter-track">
                <span className="demo-meter-fill" style={{ width: `${meter.amountPct}%` }} />
                <span
                  className="demo-meter-mark demo-meter-mark--threshold"
                  style={{ left: `${meter.thresholdPct}%` }}
                />
                <span
                  className="demo-meter-mark demo-meter-mark--limit"
                  style={{ left: `${meter.limitPct}%` }}
                />
              </div>
              <div className="demo-meter-legend">
                <span>Asked</span>
                <span>Ask person</span>
                <span>Max</span>
              </div>
            </div>
          ) : null}

          <button className="landing-text-button" type="button" onClick={() => applyPreset(presets[0])}>
            Reset example
          </button>
        </div>

        <div
          key={flash}
          className="decision-output decision-output--rich"
          data-decision={outcomeKey}
          aria-live="polite"
          aria-atomic="true"
        >
          <div className="workbench-heading">
            <span>Result</span>
            {result.decision ? <DecisionBadge decision={result.decision} /> : (
              <span className="landing-tag">Needs input</span>
            )}
          </div>

          <div className="decision-hero">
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
            <div>
              <h3 className="decision-headline">{result.headline}</h3>
              <p className="decision-amount">
                ${input.amount}
                <span>USDC</span>
              </p>
              <p className="decision-path">ResearchBot → Acme Data</p>
            </div>
          </div>

          <div className="decision-checks" id="demo-validation">
            <p className="decision-checks-label">Why</p>
            <ul>
              {checks.map((check) => (
                <li key={check.label} data-ok={check.ok}>
                  <span aria-hidden="true">{check.ok ? "✓" : "✗"}</span>
                  {check.label}
                </li>
              ))}
            </ul>
          </div>

          <div className="decision-next">
            <strong>{next.label}</strong>
            <span>{next.detail}</span>
            <small>No funds move</small>
          </div>
        </div>
      </div>

      <div className="landing-underworkbench">
        <span>Nothing real is paid here</span>
        <Link href="/preflight">
          See the full journey <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </section>
  );
}
