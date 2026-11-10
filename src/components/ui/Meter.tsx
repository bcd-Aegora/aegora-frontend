type MeterProps = {
  label: string;
  /** Display values only; the backend enforces the real limit. */
  used: number;
  limit: number;
  valueText: string;
};

export function Meter({ label, used, limit, valueText }: MeterProps) {
  const ratio = limit > 0 ? Math.min(used / limit, 1) : 0;
  const hot = ratio >= 0.8;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-brand-muted">{label}</span>
        <span className="font-semibold tabular-nums">{valueText}</span>
      </div>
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
