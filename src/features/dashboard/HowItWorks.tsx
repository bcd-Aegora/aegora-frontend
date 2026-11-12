import Link from "next/link";
import { Term } from "@/components/ui";

const STEPS = [
  {
    n: "1",
    title: "An agent asks",
    body: (
      <>
        Your <Term id="agent" /> wants to pay a <Term id="provider" /> for something, and sends a request.
      </>
    ),
    href: "/agents",
    link: "Agents",
  },
  {
    n: "2",
    title: "Aegora decides",
    body: (
      <>
        It checks your <Term id="policy" />, then answers Allow, <Term id="review" /> or Block.
      </>
    ),
    href: "/policies",
    link: "Policies",
  },
  {
    n: "3",
    title: "You stay in control",
    body: <>Anything risky waits for a person. You see the amount and reason before you approve.</>,
    href: "/approvals",
    link: "Approvals",
  },
] as const;

/** Three plain steps that explain the whole product, so no page has to assume the reader already knows. */
export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="space-y-4">
      <h2 id="how-title" className="font-display text-xl font-semibold tracking-tight">
        How Aegora works
      </h2>
      <ol className="grid gap-3 md:grid-cols-3">
        {STEPS.map((step) => (
          <li key={step.n} className="glass-thin how-step relative flex gap-4 rounded-[1.35rem] p-5 sm:p-6">
            <span
              aria-hidden="true"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#2e43b4,#192b78)] font-display text-base font-bold text-white shadow-[inset_0_1px_0_#ffffff40,0_8px_16px_-10px_#192b7880]"
            >
              {step.n}
            </span>
            <div className="min-w-0">
              <p className="font-display text-base font-semibold tracking-tight">{step.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-brand-muted">{step.body}</p>
              <Link
                href={step.href}
                className="mt-2 inline-flex min-h-8 items-center text-sm font-semibold text-brand-indigo underline underline-offset-2"
              >
                Open {step.link}
              </Link>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
