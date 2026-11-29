import { useRef } from "react";
import { Button, Monogram, ROW_INTERACTIVE, ROW_SURFACE, StatusBadge } from "@/components/ui";
import { lifecycleBadgeTone, lifecycleLabel } from "./lifecycleStatus";
import { HEALTH_LABEL, HEALTH_TONE, VERIFICATION_LABEL, VERIFICATION_TONE } from "./statusStyles";
import { hasPrice, isUncovered, priceLabel } from "./serviceListing";
import type { Service } from "./types";

/** Six columns on desktop; on mobile the row stacks and the price and network move under the name. */
export const SERVICE_GRID =
  "md:grid md:grid-cols-[minmax(0,2.4fr)_minmax(6.5rem,auto)_minmax(0,1fr)_minmax(0,2fr)_minmax(7rem,auto)_auto] md:items-center md:gap-4";

type Props = {
  service: Service;
  onOpen: (service: Service, trigger: HTMLElement) => void;
};

/** One service summary. The button is the single keyboard stop; a click on the row does the same. */
export function ServiceRow({ service, onOpen }: Props) {
  /* The action button is the focus target, so a drawer that closes can return focus to it. */
  const actionRef = useRef<HTMLButtonElement>(null);
  const uncovered = isUncovered(service);

  return (
    <li
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("button")) return;
        if (actionRef.current) onOpen(service, actionRef.current);
      }}
      className={`${ROW_SURFACE} ${ROW_INTERACTIVE} ${SERVICE_GRID}`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <Monogram name={service.providerName} />
        <div className="min-w-0">
          <p className="truncate font-semibold tracking-tight">{service.name}</p>
          <p className="truncate text-xs text-brand-muted">
            {service.providerName} · {service.category}
          </p>
        </div>
      </div>

      <div className="mt-3 md:mt-0">
        <p className="font-display text-base font-bold tabular-nums">
          <span className="sr-only">Price per call: {hasPrice(service) ? "" : "not listed "}</span>
          {priceLabel(service)}
        </p>
        <p className="text-xs text-brand-muted md:hidden">{service.network}</p>
      </div>

      <p className="hidden text-sm text-brand-muted md:block">
        <span className="sr-only">Network: </span>
        {service.network}
      </p>

      <div className="mt-2 flex flex-wrap gap-1.5 md:mt-0">
        <StatusBadge tone={VERIFICATION_TONE[service.verification]}>{VERIFICATION_LABEL[service.verification]}</StatusBadge>
        <StatusBadge tone={HEALTH_TONE[service.health]}>{HEALTH_LABEL[service.health]}</StatusBadge>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5 md:mt-0">
        <StatusBadge tone={lifecycleBadgeTone(service)}>{lifecycleLabel(service)}</StatusBadge>
        {uncovered ? <StatusBadge tone="warning">No policy</StatusBadge> : null}
      </div>

      <div className="mt-3 md:mt-0 md:justify-self-end">
        <Button
          ref={actionRef}
          variant="secondary"
          className="w-full md:w-auto"
          aria-label={`Details for ${service.providerName} ${service.name}`}
          onClick={(event) => onOpen(service, event.currentTarget)}
        >
          Details
        </Button>
      </div>
    </li>
  );
}
