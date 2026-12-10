/**
 * Shared look for a row in a console list (policies, services, ...). A page supplies only its own
 * column template; the surface, spacing and hover come from here so rows feel the same everywhere.
 */
export const ROW_SURFACE = "glass-thin rounded-2xl p-4 transition duration-200 md:py-3.5";

/** Add when the whole row opens something: pointer cursor and a lift to white on hover (desktop only). */
export const ROW_INTERACTIVE = "md:cursor-pointer md:hover:!bg-surface-hover md:hover:!shadow-[var(--shadow-raise-1)]";

type HeaderProps = {
  /** The same column template the rows use, so headings line up. */
  grid: string;
  headings: readonly string[];
};

/** Column headings, desktop only. Hidden from assistive tech: each row cell names itself. */
export function ListHeader({ grid, headings }: HeaderProps) {
  return (
    <div
      aria-hidden="true"
      className={`hidden px-4 pb-2.5 text-xs font-semibold tracking-wide text-brand-muted uppercase ${grid}`}
    >
      {headings.map((heading) => (
        <span key={heading}>{heading}</span>
      ))}
      <span />
    </div>
  );
}
