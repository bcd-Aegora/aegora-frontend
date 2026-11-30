import type { ReactNode } from "react";

type EmptyStateProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  /** A decorative illustration in place of the default orb. */
  art?: ReactNode;
};

export function EmptyState({ title, description, action, art }: EmptyStateProps) {
  return (
    <div className="ui-empty glass-thin rounded-[1.5rem] !border-ink/5 px-6 py-14 text-center">
      {art ? (
        <div className="mb-4 flex justify-center">{art}</div>
      ) : (
        <div
          aria-hidden="true"
          className="mx-auto mb-5 h-14 w-14 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffffee,#a4e8f655_45%,#cab2f640_70%,transparent_75%)]"
        />
      )}
      <p className="font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl">{title}</p>
      {description ? (
        <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-brand-muted sm:text-[0.95rem]">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-6 flex justify-center">{action}</div> : null}
    </div>
  );
}
