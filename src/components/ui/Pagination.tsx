import { Button } from "./Button";
import { pageSlots } from "./paginationModel";

/**
 * Previous, page numbers and Next. Narrow screens replace the numbers with "Page N of M".
 * Renders nothing when everything fits on one page.
 */
export function Pagination({
  page,
  pageCount,
  onChange,
  label,
}: {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  /** Names the navigation for screen readers, for example "Agent pages". */
  label: string;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap items-center justify-center gap-1.5">
        <li>
          <Button variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
            Previous
          </Button>
        </li>
        <li className="px-2 text-sm text-brand-muted tabular-nums sm:hidden">
          Page {page} of {pageCount}
        </li>
        {pageSlots(page, pageCount).map((slot) =>
          typeof slot === "number" ? (
            <li key={slot} className="hidden sm:block">
              <Button
                variant={slot === page ? "primary" : "secondary"}
                className="min-w-11 tabular-nums"
                aria-label={`Page ${slot}`}
                aria-current={slot === page ? "page" : undefined}
                onClick={() => onChange(slot)}
              >
                {slot}
              </Button>
            </li>
          ) : (
            <li key={slot} aria-hidden="true" className="hidden px-1 text-brand-muted sm:block">
              …
            </li>
          ),
        )}
        <li>
          <Button variant="secondary" disabled={page >= pageCount} onClick={() => onChange(page + 1)}>
            Next
          </Button>
        </li>
      </ul>
    </nav>
  );
}
