import { useId, type ReactNode } from "react";

type RingGaugeProps = {
  label: string;
  /** Display values only; the backend enforces the real limit. */
  used: number;
  limit: number;
  valueText: string;
  /** Shown in the middle of the ring. Defaults to the percentage. */
  children?: ReactNode;
  size?: number;
};

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * A round version of Meter for the one number that matters most on a screen.
 * It turns amber at 80% like Meter does, and the full value is always printed as text,
 * so the ring is never the only way to read it.
 */
export function RingGauge({ label, used, limit, valueText, children, size = 148 }: RingGaugeProps) {
  const gradient = useId();
  const ratio = limit > 0 ? Math.min(used / limit, 1) : 0;
  const hot = ratio >= 0.8;
  const offset = CIRCUMFERENCE * (1 - ratio);

  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={limit}
      aria-valuenow={Math.min(used, limit)}
      aria-valuetext={valueText}
      className="relative shrink-0"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={hot ? "#e0a13a" : "#8b8ff0"} />
            <stop offset="100%" stopColor={hot ? "#c2410c" : "#192b78"} />
          </linearGradient>
        </defs>
        <circle cx="64" cy="64" r={RADIUS} fill="none" stroke="var(--brand-ice)" strokeWidth="11" />
        <circle
          cx="64"
          cy="64"
          r={RADIUS}
          fill="none"
          stroke={`url(#${gradient})`}
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={ratio === 0 ? CIRCUMFERENCE : offset}
          className="ring-fill"
          style={{ ["--ring-len" as string]: CIRCUMFERENCE }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        {children ?? (
          <span className="font-display text-3xl font-bold tracking-tight text-brand-indigo tabular-nums">
            {Math.round(ratio * 100)}%
          </span>
        )}
      </div>
    </div>
  );
}
