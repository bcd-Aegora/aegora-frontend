import Link from "next/link";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import { HeroStage } from "./HeroStage";
import { GovernanceStory } from "./GovernanceStory";
import { GovernanceDemo } from "./GovernanceDemo";
import { ProductPreview } from "./ProductPreview";

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={diagonal ? "M6 18 18 6M6 6h12v12" : "M4 12h15m-6-6 6 6-6 6"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export function LandingPage() {
  return (
    <main className="landing">
      <a className="landing-skip" href="#main-content">Skip to content</a>
      <header className="landing-header">
        <Link href="/" aria-label="Aegora home" className="landing-brand"><BrandWordmark /></Link>
        <nav aria-label="Main navigation"><a href="#how-it-works">How it works</a><a href="#product">The workspace</a><a href="#developers">Developers</a></nav>
        <Link href="/overview" className="landing-nav-cta">Open console <Arrow diagonal /></Link>
      </header>
      <section className="landing-hero" id="main-content" aria-labelledby="hero-heading">
        <div className="landing-hero-copy">
          <h1 id="hero-heading">Autonomy,<br />without losing<br /><span>control.</span></h1>
          <p>Give AI agents the freedom to transact while keeping every payment governed, accountable and verifiable.</p>
          <div className="landing-actions"><a href="#playground" className="landing-button">Explore the demo <Arrow /></a><Link href="/preflight" className="landing-secondary">Enter the workspace <Arrow diagonal /></Link></div>
          <div className="hero-note"><span className="stage-dot" /><span>Built around policy. Designed for accountability.</span></div>
        </div>
        <HeroStage />
      </section>
      <div className="landing-principle"><span>Agent payment governance</span><p>The agent proposes.<br className="mobile-break" /> <strong>Your policy decides.</strong></p><a href="#how-it-works" aria-label="Explore the governance workflow"><Arrow /></a></div>
      <section className="landing-section landing-problem" aria-labelledby="problem-title">
        <h2 id="problem-title">Give them the keys.<br /><span>Keep the boundaries.</span></h2>
        <div><p className="problem-lead">Autonomous agents can buy APIs, data and compute. That doesn’t mean they should hold unlimited financial authority.</p><p>Aegora puts a governance layer between an agent’s intent and a payment. Set the budget, define trusted providers and decide when a person needs to step in.</p><dl className="problem-principles"><div><dt>Bounded spending</dt><dd>Limits that travel with the agent.</dd></div><div><dt>Human judgment</dt><dd>Review where policy requires it.</dd></div><div><dt>Traceable decisions</dt><dd>The reason stays with the request.</dd></div></dl></div>
      </section>
      <GovernanceStory />
      <GovernanceDemo />
      <ProductPreview />
      <section className="landing-section developer-section" id="developers" aria-labelledby="developer-title">
        <div><h2 id="developer-title">Payment rails.<br /><span>With guardrails.</span></h2><p>x402 connects payment to an HTTP request. Aegora’s governance sits before payment authorization, where workspace identity, policy, provider trust and risk can be checked.</p><p className="developer-note">Integration architecture · the console is currently a demo. Production authentication and payment adapters are not connected.</p><a className="landing-secondary" href="https://github.com/bcd-Aegora/aegora-docs/blob/main/architecture/API_CONTRACT.md" target="_blank" rel="noreferrer">Read the API contract <Arrow diagonal /></a></div>
        <div className="developer-console"><div className="developer-console-title"><span>Governed request lifecycle</span><span>Conceptual flow</span></div><ol><li><span>01</span><code>Agent requests a paid service</code><small>Provider returns a payment requirement</small></li><li><span>02</span><code>POST /v1/preflight</code><small>Normalize intent; evaluate authority and policy</small></li><li><span>03</span><code>ALLOW | REVIEW | BLOCK</code><small>Hold or reject before any payment is attempted</small></li><li><span>04</span><code>Authorized payment → service response</code><small>Record settlement outcome and verification evidence</small></li></ol><p>Authorization ≠ settlement. Both need their own evidence.</p></div>
      </section>
      <section className="landing-section landing-questions" aria-labelledby="questions-title"><h2 id="questions-title">Clear boundaries.<br />Clear answers.</h2><div>
        <details><summary>Does the demo move money?</summary><p>No. All requests, policy decisions and evidence in this experience are illustrative. No wallet is connected and no transaction is sent.</p></details>
        <details><summary>Who makes the payment decision?</summary><p>Organizational policy determines whether a request is allowed, held for human review or blocked. The mascot explains the journey; it does not authorize payments.</p></details>
        <details><summary>What does blockchain evidence prove?</summary><p>Verification-relevant commitments can link a recorded policy or receipt to an on-chain reference. They support auditability; they do not replace authorization or prove a provider’s service quality.</p></details>
        <details><summary>What happens if settlement is uncertain?</summary><p>An unknown outcome must be reconciled before retrying. Authorization is not proof of settlement, and an automatic retry could cause a duplicate payment.</p></details>
      </div></section>
      <section className="landing-close" aria-labelledby="close-title"><div className="landing-close-rule" aria-hidden="true" /><h2 id="close-title">Let autonomy move.<br /><span>Keep control.</span></h2><p>Follow a request from its first intent to its final evidence.</p><Link href="/preflight" className="landing-button">Start the guided demo <Arrow /></Link><span className="landing-close-note">A simulated workspace. No real funds.</span></section>
      <footer className="landing-footer"><Link href="/" className="landing-brand" aria-label="Aegora home"><BrandWordmark /></Link><p>Autonomy, without losing control.</p><a href="https://github.com/bcd-Aegora/aegora-docs" target="_blank" rel="noreferrer">Documentation <Arrow diagonal /></a><a href="#main-content">Back to top ↑</a></footer>
    </main>
  );
}
