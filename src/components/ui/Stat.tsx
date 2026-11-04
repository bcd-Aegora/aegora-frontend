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
      <span className="text-sm text-brand-muted">{label}</span>
      <strong className="font-display text-3xl font-bold tracking-tight text-brand-indigo tabular-nums sm:text-4xl">
        {value}
      </strong>
      {hint ? <span className="text-xs text-brand-muted">{hint}</span> : null}
    </>
  );
  const classes = bare
    ? `flex h-full flex-col gap-1 px-4 py-4 text-ink ${attention ? "bg-warn-soft/50" : ""}`
    : `flex h-full flex-col gap-1 rounded-xl border bg-white px-4 py-4 text-ink shadow-[0_1px_2px_#192b780a] ${
        attention ? "border-warn/50" : "border-brand-indigo/10"
      }`;
  if (!href) return <div className={classes}>{body}</div>;
  return (
    <Link
      href={href}
      className={`${classes} transition duration-150 hover:border-brand-indigo/30 hover:bg-brand-pearl active:scale-[0.99]`}
    >
      {body}
    </Link>
  );
}
