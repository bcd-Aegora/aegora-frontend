import { DECISION_META, type Decision } from "@/lib/domain/decision";
import { formatAmount, toNumber } from "@/lib/format";
import type { Transaction } from "./types";

const ORDER: readonly Decision[] = ["ALLOW", "REVIEW", "BLOCK"];
const BAR: Record<Decision, string> = { ALLOW: "bg-ok", REVIEW: "bg-warn", BLOCK: "bg-bad" };

/**
 * "Where did the requested money go?" in one glance: a bar split by amount (not by count),
 * plus three plain totals. Sums are display only; the backend ledger is the record.
 * Totals are only shown when every row uses the same asset, so we never add USDC to something else.
 */
export function TransactionsSummary({ transactions }: { transactions: readonly Transaction[] }) {
  if (transactions.length === 0) return null;
  const asset = transactions[0].asset;
  if (!transactions.every((tx) => tx.asset === asset)) return null;

  const sum = (list: readonly Transaction[]) => list.reduce((total, tx) => total + toNumber(tx.amount), 0);
  const money = (n: number) => formatAmount(n.toFixed(2), asset);

  const byDecision = Object.fromEntries(
    ORDER.map((d) => [d, sum(transactions.filter((tx) => tx.decision === d))]),
  ) as Record<Decision, number>;
  const requested = sum(transactions);
  const moved = sum(transactions.filter((tx) => tx.outcome === "SETTLED"));
  const held = sum(transactions.filter((tx) => tx.outcome === "AWAITING_APPROVAL" || tx.outcome === "APPROVED_SETTLING"));
  const stopped = sum(transactions.filter((tx) => ["REFUSED", "REJECTED", "EXPIRED"].includes(tx.outcome)));

  const summary = ORDER.map((d) => `${money(byDecision[d])} ${DECISION_META[d].label.toLowerCase()}`).join(", ");

  return (
    <section aria-label="Payment totals" className="premium-hero space-y-7 rounded-[1.6rem] p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-white/70 uppercase">Requested in total</p>
          <p className="mt-2 font-display text-5xl font-bold tracking-tight text-white tabular-nums sm:text-6xl">
            {money(requested)}
          </p>
        </div>
        <p className="max-w-xs text-xs leading-relaxed text-white/70">
          Across {transactions.length} requests. The bar is sized by amount, not by how many requests.
        </p>
      </div>

      {requested > 0 ? (
        <div
          role="img"
          aria-label={`Requested amount by decision: ${summary}`}
          className="reveal-x flex h-3 gap-1 overflow-hidden rounded-full bg-white/15"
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

      <dl className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Funds moved", value: moved, tone: "bg-ok", note: "Settled payments" },
          { label: "On hold", value: held, tone: "bg-warn", note: "Waiting or settling" },
          { label: "Stopped", value: stopped, tone: "bg-bad", note: "Refused, rejected or expired" },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl bg-white/10 px-4 py-3.5 backdrop-blur-sm">
            <dt className="flex items-center gap-2 text-xs font-semibold text-white/75">
              <span aria-hidden="true" className={`h-2 w-2 rounded-full ${item.tone}`} />
              {item.label}
            </dt>
            <dd className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white tabular-nums">{money(item.value)}</dd>
            <dd className="text-xs text-white/65">{item.note}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
