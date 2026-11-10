const steps = [
  {
    n: "01",
    verb: "Ask",
    title: "Agent wants a paid service",
    tech: null,
    detail: "Capture who, how much, asset, and network.",
  },
  {
    n: "02",
    verb: "Check",
    title: "Run preflight",
    tech: "POST /v1/preflight",
    detail: "Verify identity, policy, seller trust, and risk.",
  },
  {
    n: "03",
    verb: "Decide",
    title: "Allow · Review · Block",
    tech: null,
    detail: "Proceed, wait for a person, or stop — before any payment.",
    outcomes: [
      { label: "Allow", tone: "ok" },
      { label: "Review", tone: "warn" },
      { label: "Block", tone: "bad" },
    ],
  },
  {
    n: "04",
    verb: "Record",
    title: "Pay only if allowed",
    tech: null,
    detail: "Keep the policy version and settlement proof.",
  },
] as const;

export function DeveloperIntegration() {
  return (
    <section id="developers" className="landing-section developer-section" aria-labelledby="integration-title">
      <div className="developer-copy">
        <p className="landing-eyebrow">03 · For builders</p>
        <h2 id="integration-title">
          Ask. Check.
          <br />
          <span>Decide. Record.</span>
        </h2>
        <p>
          x402 ties payment to an HTTP request. Aegora adds your org checks before payment can
          happen.
        </p>
        <p className="developer-note">Demo flow only — auth and payment adapters are not connected here.</p>
        <a
          className="landing-secondary"
          href="https://github.com/bcd-Aegora/aegora-docs/blob/main/architecture/API_CONTRACT.md"
          target="_blank"
          rel="noreferrer"
        >
          Read the API contract →
        </a>
      </div>

      <div className="developer-console">
        <div className="developer-console-title">
          <span>How a request moves</span>
          <span>4 steps</span>
        </div>
        <ol className="developer-steps">
          {steps.map((step) => (
            <li key={step.n} data-verb={step.verb.toLowerCase()} data-highlight={step.verb === "Decide" ? "true" : undefined}>
              <span className="developer-step-n" aria-hidden="true">
                {step.n}
              </span>
              <div className="developer-step-body">
                <p className="developer-step-verb">{step.verb}</p>
                <p className="developer-step-title">{step.title}</p>
                {step.tech ? <code className="developer-step-tech">{step.tech}</code> : null}
                <small>{step.detail}</small>
                {"outcomes" in step && step.outcomes ? (
                  <div className="developer-outcomes" aria-label="Possible decisions">
                    {step.outcomes.map((outcome) => (
                      <span key={outcome.label} data-tone={outcome.tone}>
                        {outcome.label}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
        <p className="developer-foot">Permission to pay ≠ proof of payment. Keep both.</p>
      </div>
    </section>
  );
}
