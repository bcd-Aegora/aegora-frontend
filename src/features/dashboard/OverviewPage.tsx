import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";

const CARDS = [
  { label: "Agents", value: "3", href: "/agents" },
  { label: "Policies", value: "1", href: "/policies" },
  { label: "Approvals waiting", value: "2", href: "/approvals" },
] as const;

export function OverviewPage() {
  return (
    <section>
      <PageHeader
        title="Overview"
        description="This workspace is where agents propose payments and Aegora decides."
      />
      <p className="mt-2 text-sm text-brand-muted">
        Illustrative demo counts — not live backend data.
      </p>
      <div className="mt-4 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:mt-5 sm:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] sm:gap-3">
        {CARDS.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="flex flex-col gap-1.5 rounded-lg border border-brand-indigo/10 bg-white px-4 py-4 text-ink transition hover:border-brand-indigo/25"
          >
            <span className="text-sm text-brand-muted">{card.label}</span>
            <strong className="font-display text-3xl font-bold tracking-tight text-brand-indigo">
              {card.value}
            </strong>
          </Link>
        ))}
      </div>
      <div className="mt-8">
        <h2 className="mb-2.5 text-lg">Next steps</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-brand-muted">
          <li>
            <Link className="text-brand-indigo underline underline-offset-2" href="/agents">
              Review agents
            </Link>
          </li>
          <li>
            <Link className="text-brand-indigo underline underline-offset-2" href="/policies">
              Open policies
            </Link>
          </li>
          <li>
            <Link className="text-brand-indigo underline underline-offset-2" href="/approvals">
              Check approvals
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
