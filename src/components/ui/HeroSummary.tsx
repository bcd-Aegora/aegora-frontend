import type { ReactNode } from "react";

export type HeroFigure = { label: string; value: ReactNode; dot?: string };

/**
 * The one dark summary card a list screen opens with: a headline number plus a few supporting
 * figures. Counts only; money and policy truth stay with the backend. Colour never carries the
 * meaning alone, since every figure keeps its printed label.
 */
export function HeroSummary({
  label,
  value,
  note,
  figures,
  ariaLabel,
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  figures: readonly HeroFigure[];
  ariaLabel: string;
}) {
  return (
    <section aria-label={ariaLabel} className="premium-hero space-y-7 rounded-[1.6rem] p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-white/70 uppercase">{label}</p>
          <p className="mt-2 font-display text-5xl font-bold tracking-tight text-white tabular-nums sm:text-6xl">
            {value}
          </p>
        </div>
        {note ? <p className="hero-note max-w-xs text-xs leading-relaxed">{note}</p> : null}
      </div>
      <dl className={`grid gap-3 ${figures.length >= 4 ? "sm:grid-cols-4" : "sm:grid-cols-3"}`}>
        {figures.map((figure) => (
          <div key={figure.label} className="rounded-2xl bg-white/10 px-4 py-3.5">
            <dt className="flex items-center gap-2 text-xs font-semibold">
              {figure.dot ? <span aria-hidden="true" className={`h-2 w-2 rounded-full ${figure.dot}`} /> : null}
              {figure.label}
            </dt>
            <dd className="mt-1.5 font-display text-2xl font-bold tracking-tight tabular-nums">{figure.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
