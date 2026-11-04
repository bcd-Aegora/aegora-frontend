import type { ElementType, ReactNode } from "react";

type CardProps = {
  as?: ElementType;
  /** attention = a human needs to look at this. */
  tone?: "default" | "attention" | "danger" | "muted";
  className?: string;
  children: ReactNode;
};

const TONE = {
  default: "border-white/80 bg-white shadow-[0_1px_2px_#192b780a,0_12px_32px_#4a5bbd14]",
  attention: "border-warn/50 bg-white shadow-[0_0_0_3px_#c48a1214,0_1px_2px_#192b780a,0_12px_32px_#c48a1214]",
  danger: "border-bad/40 bg-white shadow-[0_0_0_3px_#d6455d14,0_1px_2px_#192b780a]",
  muted: "border-brand-indigo/10 bg-brand-pearl/60",
} as const;

export function Card({ as: Tag = "div", tone = "default", className = "", children }: CardProps) {
  return (
    <Tag className={`rounded-xl border p-4 sm:p-5 ${TONE[tone]} ${className}`.trim()}>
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
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="font-display text-lg font-semibold tracking-tight">{title}</h2>
        {hint ? <p className="mt-0.5 text-sm text-brand-muted">{hint}</p> : null}
      </div>
      {action}
    </div>
  );
}
