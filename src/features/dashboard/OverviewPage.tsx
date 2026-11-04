import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";

const CARDS = [
  { label: "Agents", value: "3", hint: "1 active · 1 paused · 1 revoked", href: "/agents" },
  { label: "Policies", value: "1", hint: "Pinned to active agents", href: "/policies" },
  { label: "Approvals waiting", value: "2", hint: "Nothing settles until reviewed", href: "/approvals", attention: true },
] as const;

const DECISIONS = [
  { tone: "success", label: "ALLOW", text: "Within policy. The payment can proceed." },
  { tone: "warning", label: "REVIEW", text: "A person must decide first. It does not settle meanwhile." },
  { tone: "danger", label: "BLOCK", text: "Outside policy. The payment is refused." },
] as const;

export function OverviewPage() {
  return (
    <section className="space-y-8">
      <PageHeader
        title="Overview"
        description="Agents propose payments. Aegora decides."
        eyebrow={<StatusBadge tone="neutral">Illustrative demo data</StatusBadge>}
      />

      <ul className="grid grid-cols-1 gap-3 min-[560px]:grid-cols-3">
        {CARDS.map((card) => (
          <li key={card.href}>
            <Link
              href={card.href}
              className={`group flex h-full flex-col gap-1 rounded-xl border bg-white px-4 py-4 text-ink transition hover:-translate-y-0.5 hover:border-brand-indigo/30 hover:shadow-[0_10px_24px_#192b7810] ${
                "attention" in card
                  ? "border-[#c48a12]/40"
                  : "border-brand-indigo/10"
              }`}
            >
              <span className="text-sm text-brand-muted">{card.label}</span>
              <strong className="font-display text-4xl font-bold tracking-tight text-brand-indigo">
                {card.value}
              </strong>
              <span className="text-xs text-brand-muted">{card.hint}</span>
              <span className="mt-2 text-sm font-semibold text-brand-indigo">
                Open <span aria-hidden="true" className="inline-block transition group-hover:translate-x-0.5">→</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div>
        <h2 className="font-display text-xl tracking-tight">Every request ends one of three ways</h2>
        <ul className="mt-3 grid gap-2.5 min-[560px]:grid-cols-3">
          {DECISIONS.map((item) => (
            <li
              key={item.label}
              className="flex flex-col items-start gap-2 rounded-xl border border-brand-indigo/10 bg-white p-4"
            >
              <StatusBadge tone={item.tone}>{item.label}</StatusBadge>
              <p className="text-sm text-brand-muted">{item.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
