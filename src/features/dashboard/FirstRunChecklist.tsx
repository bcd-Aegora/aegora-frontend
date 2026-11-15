import Link from "next/link";
import type { FirstRunStep } from "./firstRunSteps";

const WORD = { done: "Done", todo: "To do", unknown: "Could not check" } as const;
const GLYPH = { done: "✓", todo: "", unknown: "?" } as const;

/** Three steps that tick from real data. AERI is allowed here (spec §6.2 rule 7) but not required. */
export function FirstRunChecklist({
  steps,
  canLink,
}: {
  steps: readonly FirstRunStep[];
  canLink: (href: string) => boolean;
}) {
  return (
    <section aria-labelledby="first-run-title" className="rounded-xl border border-ink/10 bg-white p-5">
      <h2 id="first-run-title" className="font-display text-lg font-bold tracking-tight text-brand-indigo">
        Get your first payment decided
      </h2>
      <ol className="mt-3 grid gap-2">
        {steps.map((step) => (
          <li key={step.id} className="flex items-center gap-3 text-sm">
            <span
              aria-hidden="true"
              className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border text-xs font-bold ${
                step.state === "done" ? "border-transparent bg-ok-soft text-ok-ink" : "border-ink/20 text-brand-muted"
              }`}
            >
              {GLYPH[step.state]}
            </span>
            {canLink(step.href) && step.state !== "done" ? (
              <Link href={step.href} className="font-semibold text-brand-indigo underline underline-offset-2">
                {step.label}
              </Link>
            ) : (
              <span className={step.state === "done" ? "text-brand-muted" : ""}>{step.label}</span>
            )}
            {step.state === "unknown" ? (
              <span className="text-xs text-brand-muted">{WORD.unknown}</span>
            ) : (
              <span className="sr-only"> ({WORD[step.state]})</span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
