import type { ElementType, ReactNode } from "react";

type CardProps = {
  as?: ElementType;
  /**
   * default   resting surface
   * featured  the one card a screen is about: opal hairline edge, higher elevation
   * attention a human needs to look at this
   * danger    something failed closed
   * muted     recessed, for secondary groups
   */
  tone?: "default" | "featured" | "attention" | "danger" | "muted";
  /** Lifts on hover. Use only when the whole card is a target. */
  interactive?: boolean;
  className?: string;
  children: ReactNode;
};

const TONE = {
  default: "glass",
  featured: "glass-strong opal-edge",
  attention: "glass ring-4 ring-warn/15 !border-warn/45",
  danger: "glass ring-4 ring-bad/15 !border-bad/40",
  muted: "glass-thin",
} as const;

export function Card({
  as: Tag = "div",
  tone = "default",
  interactive = false,
  className = "",
  children,
}: CardProps) {
  return (
    <Tag
      className={`ui-card ui-card--${tone} rounded-[1.35rem] p-4 sm:p-5 ${TONE[tone]} ${interactive ? "lift" : ""} ${className}`.trim()}
    >
      {children}
    </Tag>
  );
}

/** Section heading used inside pages: small, quiet, consistent. */
export function SectionHeading({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">{title}</h2>
        {hint ? <p className="mt-1 text-sm leading-relaxed text-brand-muted">{hint}</p> : null}
      </div>
      {action}
    </div>
  );
}
