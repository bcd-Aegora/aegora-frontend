import type { ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  /** One or two plain sentences: what this page is. Can contain <Term> hints. */
  description?: ReactNode;
  /** Supplementary context or status, shown after the title. */
  eyebrow?: ReactNode;
  /** "Your move": the one thing a person usually does here. Keeps every page answering "what now?". */
  next?: ReactNode;
  /** Primary page-level actions, shown to the right on wide screens. */
  actions?: ReactNode;
  /** A shorter header for pages where the content below must be visible at once. */
  compact?: boolean;
};

export function PageHeader({ title, description, eyebrow, next, actions, compact = false }: PageHeaderProps) {
  return (
    <header
      className={`ui-page-header flex flex-wrap items-end justify-between gap-x-6 pb-1 ${compact ? "ui-page-header--compact gap-y-3" : "gap-y-5"}`}
    >
      <div className="max-w-2xl">
        {eyebrow ? <div className="mb-3 text-sm text-brand-muted">{eyebrow}</div> : null}
        <h1
          className={`font-display leading-[1.05] tracking-tight text-ink ${compact ? "text-[1.7rem] sm:text-[2.15rem]" : "text-[1.95rem] sm:text-[2.55rem]"}`}
        >
          {title}
        </h1>
        {description ? (
          <p
            className={`leading-relaxed text-brand-muted ${compact ? "mt-2 max-w-xl text-sm sm:text-[0.95rem]" : "mt-3.5 text-[0.98rem] sm:text-[1.08rem]"}`}
          >
            {description}
          </p>
        ) : null}
        {next ? (
          <p className="mt-5 flex items-start gap-2.5 text-sm leading-relaxed text-ink sm:text-[0.95rem]">
            <span aria-hidden="true" className="ui-page-next mt-0.5 shrink-0">
              Your move
            </span>
            <span>{next}</span>
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}
