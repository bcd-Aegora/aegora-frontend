type Figure = { label: string; value: number | string };

/** A quiet one-line summary of a list: a few counts side by side, folding to two columns on mobile. */
export function FigureStrip({ items }: { items: readonly Figure[] }) {
  return (
    <dl className="grid grid-cols-2 gap-y-4 rounded-xl border border-ink/10 bg-white px-2 py-4 sm:grid-cols-4 sm:divide-x sm:divide-ink/10">
      {items.map((item) => (
        <div key={item.label} className="flex items-baseline gap-2.5 px-4">
          <dd className="font-display text-2xl font-bold tracking-tight text-brand-indigo tabular-nums">{item.value}</dd>
          <dt className="text-sm text-brand-muted">{item.label}</dt>
        </div>
      ))}
    </dl>
  );
}
