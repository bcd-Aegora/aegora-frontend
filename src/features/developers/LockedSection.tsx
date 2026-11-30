import type { ReactNode } from "react";
import { StatusBadge } from "@/components/ui";

/** A feature the backend does not offer yet. No inputs, no fake data: it says so plainly. */
export function LockedSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="glass-thin rounded-2xl px-5 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-display text-base font-semibold tracking-tight">{title}</h3>
        <StatusBadge tone="neutral">Not available yet</StatusBadge>
      </div>
      <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-brand-muted">{children}</p>
    </section>
  );
}
