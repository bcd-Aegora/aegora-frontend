import Link from "./HardLink";

type Figure = { label: string; value: number | string; detail?: string; href?: string };

/**
 * A quiet one-line summary of a list: a few counts side by side, folding to two columns on mobile.
 * `stacked` puts each label above its value, for values too long to share a line (money with an asset).
 * A figure with an `href` is one link covering its whole cell.
 */
export function FigureStrip({ items, stacked = false }: { items: readonly Figure[]; stacked?: boolean }) {
  return (
    <dl
      className={`grid grid-cols-2 gap-y-4 rounded-xl border border-ink/10 bg-[var(--surface)] px-2 py-4 sm:grid-cols-4 sm:divide-x sm:divide-ink/10 ${
        items.length === 5 ? "lg:grid-cols-5" : ""
      }`}
    >
      {items.map((item) => {
        const value = (
          <dd className="font-display text-2xl font-bold tracking-tight text-brand-indigo tabular-nums">{item.value}</dd>
        );
        const label = <dt className="text-sm text-brand-muted">{item.label}</dt>;
        return (
          <div
            key={item.label}
            className={`min-w-0 px-4 ${stacked ? "flex flex-col gap-0.5" : "flex items-baseline gap-2.5"} ${
              item.href ? "relative hover:bg-surface-hover" : ""
            }`}
          >
            {stacked ? label : value}
            {stacked ? value : label}
            {item.detail ? <dd className="text-xs text-brand-muted tabular-nums">{item.detail}</dd> : null}
            {item.href ? (
              <dd className="absolute inset-0">
                <Link href={item.href} className="block h-full rounded-lg">
                  <span className="sr-only">Open {item.label}</span>
                </Link>
              </dd>
            ) : null}
          </div>
        );
      })}
    </dl>
  );
}
