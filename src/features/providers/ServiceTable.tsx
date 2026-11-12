import { ListHeader } from "@/components/ui";
import { SERVICE_GRID, ServiceRow } from "./ServiceRow";
import type { Service } from "./types";

type Props = {
  services: readonly Service[];
  onOpen: (service: Service, trigger: HTMLElement) => void;
};

const HEADINGS = ["Service", "Price per call", "Network", "Trust", "Access"];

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
