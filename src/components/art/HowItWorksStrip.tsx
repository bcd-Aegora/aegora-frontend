import type { ComponentType } from "react";
import type { SpotProps } from "./Spot";

export type HowItWorksStep = {
  title: string;
  text: string;
  Art: ComponentType<SpotProps>;
};

/**
 * A three-step "how it works" strip with one spot illustration per step. A real sequence, so it
 * is numbered. Used on a page while it is empty, where the person most needs the model.
 */
export function HowItWorksStrip({
  label,
  steps,
  id,
}: {
  /** Accessible name, e.g. "How budgets work". */
  label: string;
  steps: readonly HowItWorksStep[];
  id?: string;
}) {
  return (
    <section id={id} aria-label={label} className="glass rounded-[1.35rem] p-5 sm:p-6">
      <ol className="grid gap-5 md:grid-cols-3 md:gap-8">
        {steps.map(({ title, text, Art }, index) => (
          <li key={title} className="flex items-center gap-4 md:flex-col md:items-start md:gap-3">
            <Art className="w-24 transition-transform duration-300 ease-out hover:-translate-y-0.5 motion-reduce:transition-none md:w-32" />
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
