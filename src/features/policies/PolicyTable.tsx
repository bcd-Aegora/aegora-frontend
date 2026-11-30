import { ListHeader, ROW_SURFACE } from "@/components/ui";
import { POLICY_GRID, PolicyRow } from "./PolicyRow";
import type { RowLoad } from "./policyListing";
import type { AgentPolicy } from "./types";

type Props = {
  policies: readonly AgentPolicy[];
  load: RowLoad;
  canWrite: boolean;
  onOpen: (policy: AgentPolicy, trigger: HTMLElement, options?: { edit: boolean }) => void;
  onRetry: (agentId: string) => void;
};

const HEADINGS = ["Agent", "Status", "Daily budget", "Per-payment max", "Review above"];

/** Header row (desktop only) plus one row per agent. Rows are a list so screen readers get a count. */
export function PolicyTable({ policies, load, canWrite, onOpen, onRetry }: Props) {
  return (
    <div>
      <ListHeader grid={POLICY_GRID} headings={HEADINGS} />
      <ul className="space-y-2" aria-label="Spending rules by agent">
        {policies.map((policy) => (
          <PolicyRow
            key={policy.agentId}
            policy={policy}
            state={load[policy.agentId]}
            canWrite={canWrite}
            onOpen={onOpen}
            onRetry={onRetry}
          />
        ))}
      </ul>
    </div>
  );
}

/** Shown while the agent list itself is loading, in the shape of the rows that will replace it. */
export function PolicyTableSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading agents…</span>
      <div aria-hidden="true" className="space-y-2 motion-safe:animate-pulse">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className={`${ROW_SURFACE} flex items-center gap-3`}>
            <div className="h-10 w-10 shrink-0 rounded-xl bg-brand-indigo/10" />
            <div className="grid flex-1 gap-2">
              <div className="h-3.5 w-40 max-w-full rounded bg-brand-indigo/10" />
              <div className="h-3 w-24 max-w-full rounded bg-brand-indigo/10" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
