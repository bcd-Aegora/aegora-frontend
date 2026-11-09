import Link from "next/link";

const beats = [
  {
    title: "Give an agent an identity",
    detail: "Know who is asking before any spend is considered.",
  },
  {
    title: "Define its spending boundaries",
    detail: "Set the limit, review threshold, and trusted providers.",
  },
  {
    title: "Keep the decision in context",
    detail: "Inspect the policy version, reasons, and recorded evidence.",
  },
] as const;

export function ClosingInvitation() {
  return (
    <section className="closing-invitation" aria-labelledby="invitation-title">
      <div className="closing-invitation-copy">
        <p className="landing-eyebrow">Start here</p>
        <h2 id="invitation-title">
          Let agents ask.
          <br />
          <span>Keep the final say.</span>
        </h2>
        <p>
          You’ve seen the boundaries. Now follow a request through the workspace — from first intent
          to recorded decision.
        </p>
        <div className="closing-invitation-actions">
          <Link href="/preflight" className="primary">
            Explore the guided demo <span aria-hidden="true">→</span>
          </Link>
          <Link href="/signup" className="secondary">
            Create workspace
          </Link>
        </div>
        <small>Demo workspace · Illustrative data · No funds move</small>
      </div>

      <div className="closing-receipt" aria-label="What the guided demo covers">
        <span>Your next request</span>
        <ol>
          {beats.map((beat, index) => (
            <li key={beat.title}>
              <span className="closing-step" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div>
                <strong>{beat.title}</strong>
                <span>{beat.detail}</span>
              </div>
            </li>
          ))}
        </ol>
        <Link href="/preflight">
          Follow the journey <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </section>
  );
}
