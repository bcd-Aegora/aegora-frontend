import type { ReactNode } from "react";

/** Label/value grid for money-relevant facts (amount, asset, network, provider…). */
export function Facts({
  items,
  columns = 2,
}: {
  items: readonly { label: string; value: ReactNode }[];
  columns?: 2 | 3;
}) {
  return (
    <dl
      className={`grid gap-x-6 gap-y-3 ${columns === 3 ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2"}`}
    >
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-xs text-brand-muted">{item.label}</dt>
          <dd className="mt-0.5 text-sm font-semibold break-words tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
