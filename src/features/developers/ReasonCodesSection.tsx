"use client";

import { useMemo, useState } from "react";
import { EmptyState, SearchBox, SectionHeading, StatusBadge } from "@/components/ui";
import { DECISION_META, type Decision } from "@/lib/domain/decision";
import { buildReasonRows, filterReasonRows } from "./reasonCodeTable";

const DECISIONS: Decision[] = ["ALLOW", "REVIEW", "BLOCK"];

export function ReasonCodesSection() {
  const [query, setQuery] = useState("");
  const rows = useMemo(() => buildReasonRows(), []);
  const visible = useMemo(() => filterReasonRows(rows, query), [rows, query]);

  return (
    <section aria-label="Decisions and reason codes" className="space-y-4">
      <SectionHeading title="Decisions and reason codes" hint="What every response means and what to do about it." />
      <ul className="grid gap-2 sm:grid-cols-3">
        {DECISIONS.map((decision) => (
          <li key={decision} className="glass-thin rounded-xl p-3 text-sm">
            <StatusBadge tone={DECISION_META[decision].tone}>{DECISION_META[decision].label}</StatusBadge>
            <p className="mt-2 text-brand-muted">{DECISION_META[decision].summary}</p>
          </li>
        ))}
      </ul>
      <SearchBox label="Search reason codes" value={query} onChange={setQuery} placeholder="Search a code, meaning or fix" />
      {visible.length === 0 ? (
        <EmptyState title="No reason code matches" description="Clear the search to see all of them." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-ink/10 bg-white">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="bg-brand-ice/60 text-xs text-brand-muted">
              <tr>
                <th scope="col" className="px-4 py-2 font-semibold">Code</th>
                <th scope="col" className="px-4 py-2 font-semibold">Meaning</th>
                <th scope="col" className="px-4 py-2 font-semibold">What to do</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/5">
              {visible.map((row) => (
                <tr key={row.code}>
                  <td className="px-4 py-3 align-top"><code className="font-mono text-xs text-brand-indigo">{row.code}</code></td>
                  <td className="px-4 py-3 align-top">{row.meaning}</td>
                  <td className="px-4 py-3 align-top">{row.fix}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
