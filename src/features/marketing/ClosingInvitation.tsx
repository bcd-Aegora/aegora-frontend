import Link from "next/link";

const beats = [
  {
    title: "Name the agent",
    detail: "Know who is asking before any spend.",
  },
  {
    title: "Set the boundaries",
    detail: "Max spend, review line, trusted sellers.",
  },
  {
    title: "Keep the evidence",
    detail: "Policy version, reasons, and outcome.",
  },
] as const;

export function ClosingInvitation() {
  return (
    <section className="closing-invitation" aria-labelledby="invitation-title">
      <div className="closing-invitation-copy">
        <p className="landing-eyebrow">05 · Start here</p>
        <h2 id="invitation-title">
          Ready to try it
          <br />
          <span>for real?</span>
        </h2>
        <p>
          Follow one request through the workspace — or open a demo workspace and explore on your
          own.
        </p>
        <div className="closing-invitation-actions">
          <Link href="/preflight" className="primary">
            <span>Explore the guided demo</span>
            <span className="primary-orb" aria-hidden="true">
              →
            </span>
          </Link>
          <Link href="/signup" className="secondary">
            Create workspace
          </Link>
        </div>
        <small>Demo workspace · Sample data · No funds move</small>
      </div>

      <div className="closing-receipt" data-tilt aria-label="What the guided demo covers">
        <span>In the guided demo</span>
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
