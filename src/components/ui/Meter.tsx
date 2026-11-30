import type { ReactNode } from "react";

type MeterProps = {
  label: string;
  /** Display values only; the backend enforces the real limit. */
  used: number;
  limit: number;
  valueText: string;
  /** A larger rendering of the value, shown under the label, for cards where it is the main figure. */
  headline?: ReactNode;
};

export function Meter({ label, used, limit, valueText, headline }: MeterProps) {
  const ratio = limit > 0 ? Math.min(used / limit, 1) : 0;
  const hot = ratio >= 0.8;
  return (
    <div>
      {headline ? (
        <div>
          <p className="text-sm text-brand-muted">{label}</p>
          <p className="mt-0.5 tabular-nums">{headline}</p>
        </div>
      ) : (
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span className="text-brand-muted">{label}</span>
          <span className="font-semibold tabular-nums">{valueText}</span>
        </div>
      )}
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={Math.min(used, limit)}
        aria-valuetext={valueText}
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-brand-ice"
      >
        <div
          className={`reveal-x h-full rounded-full transition-[width] duration-500 ${hot ? "bg-warn" : "bg-gradient-to-r from-brand-indigo to-[#8b8ff0]"}`}
          style={{ width: `${Math.round(ratio * 100)}%` }}
        />
      </div>
    </div>
  );
}
