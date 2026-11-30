"use client";

import { useMemo, useState } from "react";
import { DecisionBadge, EmptyState, SearchBox, SectionHeading, StatusBadge } from "@/components/ui";
import { DECISION_META, type Decision } from "@/lib/domain/decision";
import { buildReasonRows, filterReasonRows } from "./reasonCodeTable";

const DECISIONS: Decision[] = ["ALLOW", "REVIEW", "BLOCK"];

export function ReasonCodesSection() {
  const [query, setQuery] = useState("");
  const rows = useMemo(() => buildReasonRows(), []);
  const visible = useMemo(() => filterReasonRows(rows, query), [rows, query]);

  return (
    <section aria-label="Decisions and reason codes" className="space-y-4">
      <SectionHeading
        title="Decisions and reason codes"
        hint="What every response means, and what to do about it."
      />

      <ul className="grid gap-3 sm:grid-cols-3">
        {DECISIONS.map((decision) => (
          <li key={decision} className="glass-thin rounded-2xl p-4 text-sm">
            <DecisionBadge decision={decision} />
            <p className="mt-2 leading-relaxed text-brand-muted">{DECISION_META[decision].summary}</p>
          </li>
        ))}
      </ul>

      <div className="glass-thin space-y-3 rounded-2xl p-4 sm:p-5">
        <SearchBox
          label="Search reason codes"
          value={query}
          onChange={setQuery}
          placeholder="Search a code, meaning or fix"
        />
        {visible.length === 0 ? (
          <EmptyState title="No reason code matches" description="Clear the search to see all of them." />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-ink/10 bg-white">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="bg-brand-ice/60 text-xs text-brand-muted">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Code
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Meaning
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    What to do
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {visible.map((row) => (
                  <tr key={row.code}>
                    <td className="px-4 py-3 align-top">
                      <code className="font-mono text-xs text-brand-indigo">{row.code}</code>
                    </td>
                    <td className="px-4 py-3 align-top text-ink">{row.meaning}</td>
                    <td className="px-4 py-3 align-top text-brand-muted">{row.fix}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {query.trim() === "" ? (
          <p className="text-xs text-brand-muted">
            <StatusBadge tone="neutral">{`${rows.length} codes`}</StatusBadge>
          </p>
        ) : (
          <p className="text-xs text-brand-muted" role="status">
            {visible.length} match{visible.length === 1 ? "" : "es"}
          </p>
        )}
      </div>
    </section>
  );
}
