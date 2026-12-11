import { ListHeader, ROW_SURFACE } from "@/components/ui";
import { SERVICE_GRID, ServiceRow } from "./ServiceRow";
import type { Service } from "./types";

type Props = {
  services: readonly Service[];
  onOpen: (service: Service, trigger: HTMLElement) => void;
};

const HEADINGS = ["Service", "Price per call", "Network", "Trust", "Access"];

const SKELETON_BAR = "rounded bg-brand-indigo/10";

/**
 * Placeholder rows in the same grid as real rows, so the list does not jump when data arrives.
 * Announced once to screen readers; pulses only when motion is allowed.
 */
export function ServiceTableSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading services…</span>
      <ListHeader grid={SERVICE_GRID} headings={HEADINGS} />
      <ul aria-hidden="true" className="space-y-2 motion-safe:animate-pulse">
        {Array.from({ length: rows }, (_, index) => (
          <li key={index} className={`${ROW_SURFACE} ${SERVICE_GRID}`}>
            <div className="flex items-center gap-3">
              <div className="size-10 shrink-0 rounded-xl bg-brand-indigo/10" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className={`h-4 w-40 max-w-full ${SKELETON_BAR}`} />
                <div className={`h-3 w-28 max-w-full ${SKELETON_BAR}`} />
              </div>
            </div>
            <div className={`mt-3 h-5 w-20 md:mt-0 ${SKELETON_BAR}`} />
            <div className={`hidden h-4 w-24 md:block ${SKELETON_BAR}`} />
            <div className="mt-2 flex gap-1.5 md:mt-0">
              <div className="h-6 w-16 rounded-full bg-brand-indigo/10" />
              <div className="h-6 w-16 rounded-full bg-brand-indigo/10" />
            </div>
            <div className="mt-2 h-6 w-16 rounded-full bg-brand-indigo/10 md:mt-0" />
            <div className="mt-3 h-11 w-full rounded-xl bg-brand-indigo/10 md:mt-0 md:w-20 md:justify-self-end" />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Header row (desktop only) plus one row per service. Rows are a list so screen readers get a count. */
export function ServiceTable({ services, onOpen }: Props) {
  return (
    <div>
      <ListHeader grid={SERVICE_GRID} headings={HEADINGS} />
      <ul className="space-y-2" aria-label="Services">
        {services.map((service) => (
          <ServiceRow key={service.id} service={service} onOpen={onOpen} />
        ))}
      </ul>
    </div>
  );
}
