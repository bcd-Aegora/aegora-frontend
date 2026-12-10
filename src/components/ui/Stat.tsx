import Link from "@/components/ui/HardLink";
import type { ReactNode } from "react";

type StatProps = {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  href?: string;
  attention?: boolean;
  /** Drop the border and fill so the tile can sit inside a shared panel. */
  bare?: boolean;
  /** A small visual (such as a Sparkline) shown beside the number. Decorative only. */
  trail?: ReactNode;
};

/** Headline number. When `href` is set the whole tile is the link. */
export function Stat({ label, value, hint, href, attention, bare, trail }: StatProps) {
  const body = (
    <>
      <span className="text-[0.7rem] font-semibold tracking-[0.04em] text-brand-muted uppercase">
        {label}
      </span>
      <span className="mt-1.5 flex items-end justify-between gap-3">
        <strong className="font-display text-3xl font-bold tracking-tight text-brand-indigo tabular-nums sm:text-4xl">
          {value}
        </strong>
        {trail ? <span className="mb-1 shrink-0">{trail}</span> : null}
      </span>
      {hint ? <span className="mt-1 text-xs leading-relaxed text-brand-muted">{hint}</span> : null}
    </>
  );
  const classes = bare
    ? `flex h-full flex-col px-5 py-4 text-ink ${attention ? "bg-warn-soft/60" : ""}`
    : `glass flex h-full flex-col rounded-[1.15rem] px-5 py-4 text-ink ${attention ? "bg-warn-soft/60" : ""}`;
  if (!href) return <div className={`ui-stat ${classes}`}>{body}</div>;
  return (
    <Link
      href={href}
      className={`ui-stat ${classes} transition duration-200 ease-[var(--ease)] hover:brightness-[1.02] active:scale-[0.99]`}
    >
      {body}
    </Link>
  );
}
