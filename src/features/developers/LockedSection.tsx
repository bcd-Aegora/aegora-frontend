import type { ReactNode } from "react";
import { Card, StatusBadge } from "@/components/ui";

/** A feature the backend does not offer yet. No inputs, no fake data: it says so plainly. */
export function LockedSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card tone="muted">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-display text-base font-semibold">{title}</h3>
        <StatusBadge tone="neutral">Not available yet</StatusBadge>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-brand-muted">{children}</p>
    </Card>
  );
}
