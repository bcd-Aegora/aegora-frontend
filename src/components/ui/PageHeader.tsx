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
    <header className="ui-page-header flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pb-1">
      <div className="max-w-2xl">
        <h1 className="text-[1.9rem] leading-[1.1] text-ink sm:text-[2.5rem]">{title}</h1>
        {eyebrow ? <div className="mt-3 text-sm text-brand-muted">{eyebrow}</div> : null}
        {description ? (
          <p className="mt-3 text-[0.95rem] leading-relaxed text-brand-muted sm:mt-4 sm:text-[1.0625rem]">
            {description}
          </p>
        ) : null}
        {next ? (
          <p className="mt-4 flex items-start gap-2.5 text-sm leading-relaxed text-ink sm:text-[0.95rem]">
            <span
              aria-hidden="true"
              className="mt-0.5 shrink-0 rounded-full bg-brand-indigo px-2 py-0.5 text-[0.65rem] font-semibold tracking-wide text-white uppercase"
            >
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
