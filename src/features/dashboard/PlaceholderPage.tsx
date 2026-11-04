import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";

type Props = {
  title: string;
  description: string;
  /** Concrete things a person will be able to do on this page once the API is connected. */
  capabilities: readonly string[];
  /** A page that works today and relates to this one. */
  meanwhile?: { label: string; href: string };
};

/**
 * Honest "not built yet" page: says what is coming and where to go now,
 * instead of a dead end with one sentence.
 */
export function PlaceholderPage({ title, description, capabilities, meanwhile }: Props) {
  return (
    <section className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        eyebrow={<StatusBadge tone="neutral">Not connected yet</StatusBadge>}
      />
      <div className="rounded-xl border border-brand-indigo/10 bg-white p-5">
        <h2 className="font-display text-lg font-semibold tracking-tight">What you will do here</h2>
        <ul className="mt-3 grid gap-2.5 text-sm text-brand-muted">
          {capabilities.map((item) => (
            <li key={item} className="flex gap-2.5">
              <span
                className="mt-[0.45em] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-lilac"
                aria-hidden="true"
              />
              {item}
            </li>
          ))}
        </ul>
        <p className="mt-4 border-t border-brand-indigo/10 pt-4 text-xs text-brand-muted">
          This page waits on the Aegora API. Decisions and money movement are made by the backend,
          never by this screen.
        </p>
      </div>
      {meanwhile ? (
        <p className="text-sm text-brand-muted">
          Meanwhile:{" "}
          <Link
            href={meanwhile.href}
            className="font-semibold text-brand-indigo underline underline-offset-2"
          >
            {meanwhile.label}
          </Link>
        </p>
      ) : null}
    </section>
  );
}
