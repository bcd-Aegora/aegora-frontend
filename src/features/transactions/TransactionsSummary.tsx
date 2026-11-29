import { DECISION_META, type Decision } from "@/lib/domain/decision";
import { formatAmount, toNumber } from "@/lib/format";
import type { Transaction } from "./types";

type Bucket = Decision | "UNKNOWN";
const ORDER: readonly Bucket[] = ["ALLOW", "REVIEW", "BLOCK", "UNKNOWN"];
const BAR: Record<Bucket, string> = { ALLOW: "bg-ok", REVIEW: "bg-warn", BLOCK: "bg-bad", UNKNOWN: "bg-brand-muted" };
const BUCKET_LABEL = (d: Bucket) => (d === "UNKNOWN" ? "not recorded" : DECISION_META[d].label.toLowerCase());

export function getOutcomeTotals(transactions: readonly Transaction[]) {
  const sum = (list: readonly Transaction[]) => list.reduce((total, tx) => total + toNumber(tx.amount), 0);
  return {
    moved: sum(transactions.filter((tx) => tx.outcome === "SETTLED")),
    held: sum(transactions.filter((tx) =>
      tx.outcome === "AWAITING_APPROVAL" || tx.outcome === "APPROVED_SETTLING"
    )),
    unknown: sum(transactions.filter((tx) => tx.outcome === "UNKNOWN_SETTLEMENT")),
    stopped: sum(transactions.filter((tx) => ["REFUSED", "REJECTED", "EXPIRED"].includes(tx.outcome))),
  };
}

/**
 * "Where did the requested money go?" in one glance: a bar split by amount (not by count),
 * plus plain outcome totals. Sums are display only; the backend ledger is the record.
 * Totals are only shown when every row uses the same asset, so we never add USDC to something else.
 */
export function TransactionsSummary({ transactions }: { transactions: readonly Transaction[] }) {
  if (transactions.length === 0) return null;
  const asset = transactions[0].asset;
  if (!transactions.every((tx) => tx.asset === asset)) return null;

  const sum = (list: readonly Transaction[]) => list.reduce((total, tx) => total + toNumber(tx.amount), 0);
  const money = (n: number) => formatAmount(n.toFixed(2), asset);

  const byDecision = Object.fromEntries(
    ORDER.map((d) => [d, sum(transactions.filter((tx) => (tx.decision ?? "UNKNOWN") === d))]),
  ) as Record<Bucket, number>;
  const requested = sum(transactions);
  const { moved, held, unknown, stopped } = getOutcomeTotals(transactions);

  // The "not recorded" bucket is mentioned only when something is in it.
  const summary = ORDER.filter((d) => d !== "UNKNOWN" || byDecision.UNKNOWN > 0)
    .map((d) => `${money(byDecision[d])} ${BUCKET_LABEL(d)}`)
    .join(", ");

  return (
    <section aria-label="Payment totals" className="glass space-y-5 rounded-[1.35rem] p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-brand-muted">Requested in total</p>
          <p className="mt-1 font-display text-3xl font-bold tracking-tight text-brand-indigo tabular-nums sm:text-4xl">
            {money(requested)}
          </p>
        </div>
        <p className="max-w-xs text-xs leading-relaxed text-brand-muted">
          Across {transactions.length} requests. The bar is sized by amount, not by how many requests.
        </p>
      </div>

      {requested > 0 ? (
        <div
          role="img"
          aria-label={`Requested amount by decision: ${summary}`}
          className="reveal-x flex h-2.5 gap-1 overflow-hidden rounded-full bg-brand-ice"
        >
          {ORDER.filter((d) => byDecision[d] > 0).map((d) => (
            <div
              key={d}
              className={`${BAR[d]} first:rounded-l-full last:rounded-r-full`}
              style={{ flexGrow: byDecision[d], flexBasis: 0 }}
            />
          ))}
        </div>
      ) : null}

      <dl className="grid gap-4 sm:grid-cols-4 sm:gap-0 sm:divide-x sm:divide-ink/5">
        {[
          { label: "Funds moved", value: moved, tone: "bg-ok", note: "Settled payments" },
          { label: "On hold", value: held, tone: "bg-warn", note: "Waiting or settling" },
          { label: "Settlement unknown", value: unknown, tone: "bg-brand-muted", note: "Final status not confirmed" },
          { label: "Stopped", value: stopped, tone: "bg-bad", note: "Refused, rejected or expired" },
        ].map((item) => (
          <div key={item.label} className="sm:px-5 sm:first:pl-0">
            <dt className="flex items-center gap-2 text-sm text-brand-muted">
              <span aria-hidden="true" className={`h-2 w-2 rounded-full ${item.tone}`} />
              {item.label}
            </dt>
            <dd className="mt-1 font-display text-2xl font-bold tracking-tight text-brand-indigo tabular-nums">{money(item.value)}</dd>
            <dd className="text-xs text-brand-muted">{item.note}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
