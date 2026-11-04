import Link from "next/link";
import type { ReactNode } from "react";

type StatProps = {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  href?: string;
  attention?: boolean;
  /** Drop the border and fill so the tile can sit inside a shared panel. */
  bare?: boolean;
};

/** Headline number. When `href` is set the whole tile is the link. */
export function Stat({ label, value, hint, href, attention, bare }: StatProps) {
  const body = (
    <>
      <span className="text-xs font-semibold tracking-wide text-brand-muted uppercase">{label}</span>
      <strong className="mt-1 font-display text-3xl font-bold tracking-tight text-brand-indigo tabular-nums sm:text-4xl">
        {value}
      </strong>
      {hint ? <span className="mt-0.5 text-xs text-brand-muted">{hint}</span> : null}
    </>
  );
  const classes = bare
    ? `flex h-full flex-col px-5 py-4 text-ink ${attention ? "bg-warn-soft/60" : ""}`
    : `glass flex h-full flex-col rounded-3xl px-5 py-4 text-ink ${attention ? "!border-warn/50" : ""}`;
  if (!href) return <div className={classes}>{body}</div>;
  return (
    <Link
      href={href}
      className={`${classes} transition duration-200 ease-[var(--ease)] hover:brightness-105 active:scale-[0.99]`}
    >
      {body}
    </Link>
  );
}
