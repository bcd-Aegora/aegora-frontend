import { ListHeader, ROW_SURFACE } from "@/components/ui";
import { POLICY_GRID, PolicyRow } from "./PolicyRow";
import { PolicyTile } from "./PolicyTile";
import type { RowLoad } from "./policyListing";
import type { PolicyView } from "./policyView";
import type { AgentPolicy } from "./types";

type Props = {
  policies: readonly AgentPolicy[];
  load: RowLoad;
  canWrite: boolean;
  view: PolicyView;
  onOpen: (policy: AgentPolicy, trigger: HTMLElement, options?: { edit: boolean }) => void;
  onRetry: (agentId: string) => void;
};

const HEADINGS = ["Agent", "Status", "Daily", "Per-pay", "Review"];
export const POLICY_CARD_GRID = "grid grid-cols-[repeat(auto-fill,minmax(min(100%,17.5rem),1fr))] gap-3";

export function PolicyTable({ policies, load, canWrite, view, onOpen, onRetry }: Props) {
  if (view === "cards") {
    return (
      <ul className={POLICY_CARD_GRID} aria-label="Spending rules by agent">
        {policies.map((policy) => (
          <PolicyTile
            key={policy.agentId}
            policy={policy}
            state={load[policy.agentId]}
            canWrite={canWrite}
            onOpen={onOpen}
            onRetry={onRetry}
          />
        ))}
      </ul>
    );
  }

  return (
    <div className="space-y-2">
      <ListHeader grid={POLICY_GRID} headings={HEADINGS} />
      <ul className="space-y-2.5" aria-label="Spending rules by agent">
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

export function PolicyTableSkeleton({ view = "cards" }: { view?: PolicyView }) {
  if (view === "cards") {
    return (
      <ul aria-hidden="true" className={`${POLICY_CARD_GRID} motion-safe:animate-pulse`}>
        {[0, 1, 2].map((key) => (
          <li key={key} className={`${ROW_SURFACE} overflow-hidden !p-0`}>
            <div className="flex items-center gap-3 bg-brand-ice px-4 py-3">
              <div className="size-13 shrink-0 rounded-xl bg-brand-indigo/10" />
              <div className="grid flex-1 gap-2">
                <div className="h-3.5 w-28 max-w-full rounded bg-brand-indigo/10" />
                <div className="h-3 w-16 max-w-full rounded bg-brand-indigo/10" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 px-4 py-3">
              <div className="h-12 rounded-xl bg-brand-indigo/10" />
              <div className="h-12 rounded-xl bg-brand-indigo/10" />
              <div className="h-12 rounded-xl bg-brand-indigo/10" />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div aria-hidden="true" className="space-y-2.5 motion-safe:animate-pulse">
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
  );
}
