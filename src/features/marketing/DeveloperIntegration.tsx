const steps = [
  {
    n: "01",
    title: "Agent requests a paid service",
    detail: "Capture provider, amount, asset and network",
  },
  {
    n: "02",
    title: "POST /v1/preflight",
    detail: "Check identity, policy, provider trust and risk",
  },
  {
    n: "03",
    title: "ALLOW · REVIEW · BLOCK",
    detail: "Proceed, wait for human review, or stop",
  },
  {
    n: "04",
    title: "Authorized payment → evidence",
    detail: "Record the policy version and settlement outcome",
  },
] as const;

export function DeveloperIntegration() {
  return (
    <section id="developers" className="landing-section developer-section" aria-labelledby="integration-title">
      <div className="developer-copy">
        <p className="landing-eyebrow">For builders</p>
        <h2 id="integration-title">
          Connect the request.
          <br />
          <span>Keep the context.</span>
        </h2>
        <p>
          x402 connects an HTTP request to payment. Aegora adds the organizational checks before an
          authorized payment can proceed.
        </p>
        <p className="developer-note">
          Conceptual integration flow. This frontend demonstrates the experience; production
          authentication and payment adapters are not connected.
        </p>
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
          <span>Request lifecycle</span>
          <span>Illustrative architecture</span>
        </div>
        <ol>
          {steps.map((step) => (
            <li key={step.n}>
              <span>{step.n}</span>
              <code>{step.title}</code>
              <small>{step.detail}</small>
            </li>
          ))}
        </ol>
        <p>Permission to pay and proof of payment are separate records.</p>
      </div>
    </section>
  );
}
