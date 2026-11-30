import { CreateAgentArt, PaymentCheckArt, SpendingRulesArt } from "./AgentArt";

const STEPS = [
  {
    title: "Create an agent",
    text: "Give it a name. It starts active with a bounded test wallet.",
    Art: CreateAgentArt,
  },
  {
    title: "Set its spending rules",
    text: "Choose a daily budget, a per-payment limit and when a person must review.",
    Art: SpendingRulesArt,
  },
  {
    title: "It asks to pay",
    text: "Each request is checked against those rules: allow, review or block.",
    Art: PaymentCheckArt,
  },
] as const;

/** The three-step path from nothing to a governed payment. A real sequence, so it is numbered. */
export function HowItWorks({ id }: { id?: string }) {
  return (
    <section id={id} aria-label="How agents work" className="glass rounded-[1.35rem] p-5 sm:p-6">
      <ol className="grid gap-5 md:grid-cols-3 md:gap-8">
        {STEPS.map(({ title, text, Art }, index) => (
          <li key={title} className="flex items-center gap-4 md:flex-col md:items-start md:gap-3">
            <Art className="w-24 md:w-32" />
            <div className="min-w-0">
              <p className="font-display text-lg font-semibold tracking-tight text-ink">
                <span className="tabular-nums">{index + 1}.</span> {title}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-brand-muted">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
