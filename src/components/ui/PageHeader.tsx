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
};

export function PageHeader({ title, description, eyebrow, next, actions }: PageHeaderProps) {
  return (
    <header className="ui-page-header flex flex-wrap items-end justify-between gap-x-6 gap-y-5 pb-1">
      <div className="max-w-2xl">
        {eyebrow ? <div className="mb-3 text-sm text-brand-muted">{eyebrow}</div> : null}
        <h1 className="font-display text-[1.95rem] leading-[1.05] tracking-tight text-ink sm:text-[2.55rem]">
          {title}
        </h1>
        {description ? (
          <p className="mt-3.5 text-[0.98rem] leading-relaxed text-brand-muted sm:text-[1.08rem]">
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
