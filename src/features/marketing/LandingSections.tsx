import Image from "next/image";
import Link from "next/link";
import { ScrubText } from "./ScrubText";

const CARD =
  "tilt group relative flex flex-col overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/75 p-7 shadow-[0_1px_2px_#192b780a,0_24px_60px_#192b780f] backdrop-blur-sm hover:shadow-[0_30px_80px_#192b7822] md:p-9";
const ZOOM = "transition-transform duration-700 ease-out group-hover:scale-105";

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-5 w-5">
      <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/** Interest: four things every request gets. 4x2 grid = 2x2 + 2x1 + 1x1 + 1x1 = 8 cells, no gaps. */
export function EvidenceBento() {
  return (
    <section
      aria-labelledby="bento-title"
      className="relative px-[7vw] py-32 md:py-48"
    >
      <div className="mx-auto max-w-6xl">
        <h2
          id="bento-title"
          className="max-w-4xl text-[clamp(2.2rem,4.6vw,4.2rem)] leading-[1.04] font-medium tracking-[-0.04em]"
        >
          Every request leaves with a decision, a reason and a{" "}
          <span
            aria-hidden="true"
            className="mx-1 inline-block h-[0.8em] w-[1.9em] rounded-full bg-[linear-gradient(110deg,var(--brand-cyan),var(--brand-lilac))] align-middle"
          />{" "}
          receipt.
        </h2>

        <div className="mt-16 grid grid-flow-dense grid-cols-1 gap-4 md:mt-20 md:grid-cols-4 md:grid-rows-2 md:gap-5">
          <article data-tilt className={`${CARD} md:col-span-2 md:row-span-2`}>
            <div className="pointer-events-none absolute -right-16 -bottom-20 h-72 w-72 rounded-full bg-[radial-gradient(circle,var(--brand-lilac),transparent_68%)] opacity-70 blur-2xl" />
            <Image
              src="/aeri/aegora-brand-mark.png"
              alt=""
              width={220}
              height={220}
              className={`relative mb-auto h-36 w-36 self-end drop-shadow-[0_24px_30px_#5b69a455] ${ZOOM}`}
            />
            <h3 className="relative mt-10 text-3xl font-semibold tracking-tight">
              Policies you can pin and prove
            </h3>
            <p className="relative mt-3 max-w-md text-brand-muted">
              Daily budgets, per-payment limits, approved providers and expiry live in a versioned
              policy. Change one and a new version is created; old decisions keep pointing at the
              version that made them.
            </p>
          </article>

          <article data-tilt className={`${CARD} md:col-span-2 !bg-[linear-gradient(135deg,#ffffffcc,#e4f6ffcc_55%,#efe7ffcc)]`}>
            <h3 className="text-2xl font-semibold tracking-tight">A person for the big ones</h3>
            <p className="mt-2 max-w-md text-brand-muted">
              Over the threshold, the payment waits. Nothing settles until a reviewer approves or
              rejects it.
            </p>
            <div className={`mt-6 flex flex-wrap gap-2 ${ZOOM} origin-left`}>
              <span className="rounded-full bg-[#b9f3f3] px-4 py-1.5 text-sm font-semibold text-[#184f59]">
                Allow
              </span>
              <span className="rounded-full bg-[#fff0c4] px-4 py-1.5 text-sm font-semibold text-[#644b17]">
                Review
              </span>
              <span className="rounded-full bg-[#ffe5e0] px-4 py-1.5 text-sm font-semibold text-[#8c1f2b]">
                Block
              </span>
            </div>
          </article>

          <article data-tilt className={`${CARD} !bg-[linear-gradient(180deg,#ffffffcc,#e9efffcc)]`}>
            <h3 className="text-xl font-semibold tracking-tight">No double pay</h3>
            <p className="mt-2 text-sm text-brand-muted">A retried request is recognised and refused.</p>
          </article>

          <article data-tilt className={`${CARD} !bg-brand-indigo text-white`}>
            <h3 className="text-xl font-semibold tracking-tight">Fails closed</h3>
            <p className="mt-2 text-sm text-white/80">Paused agent or expired policy? Settlement waits.</p>
          </article>
        </div>
      </div>
    </section>
  );
}

/** Desire: one statement, pinned, lit word by word. */
export function Statement() {
  return (
    <ScrubText text="Agents are fast and money is not forgiving. Aegora stands between the two. Each payment is judged against a pinned policy, reviewed by a person when it matters, and recorded for anyone who asks later." />
  );
}

/** Action: a loud, high-contrast close. */
export function FinalCta() {
  return <section className="marketing-finale" aria-labelledby="cta-title">
    <div className="finale-signature" aria-hidden="true">aegora</div>
    <div className="finale-content"><h2 id="cta-title">Let agents ask.<br /><span>Keep the final say.</span></h2>
    <p>Build the boundaries. Follow a request. See the reason behind every decision.</p>
    <div className="finale-actions"><Link href="/preflight" className="primary">Explore the guided demo <Arrow /></Link><Link href="/signup" className="finale-secondary">Create workspace <Arrow /></Link></div>
    <small>Simulated workspace · No wallet required · No funds move</small></div>
  </section>;
}
