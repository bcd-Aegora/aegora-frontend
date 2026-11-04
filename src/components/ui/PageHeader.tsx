import type { ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  description?: string;
  /** Small label above the title, e.g. a section or status. */
  eyebrow?: ReactNode;
  /** Primary page-level actions, shown to the right on wide screens. */
  actions?: ReactNode;
};

export function PageHeader({ title, description, eyebrow, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="max-w-2xl">
        {eyebrow ? (
          <div className="mb-2 text-xs font-semibold tracking-[0.12em] text-brand-muted uppercase">
            {eyebrow}
          </div>
        ) : null}
        <h1 className="text-[1.75rem] leading-tight text-ink sm:text-3xl md:text-4xl">{title}</h1>
        {description ? (
          <p className="mt-2 text-sm text-brand-muted sm:mt-3 sm:text-base">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}
