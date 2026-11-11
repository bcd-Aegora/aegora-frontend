import { ListHeader } from "@/components/ui";
import { POLICY_GRID, PolicyRow } from "./PolicyRow";
import type { RowLoad } from "./policyListing";
import type { AgentPolicy } from "./types";

type Props = {
  policies: readonly AgentPolicy[];
  load: RowLoad;
  canWrite: boolean;
  onOpen: (policy: AgentPolicy, trigger: HTMLElement) => void;
  onRetry: (agentId: string) => void;
};

const HEADINGS = ["Agent", "Status", "Version", "Daily budget", "Per-tx max", "Review above", "Evidence"];

/** Header row (desktop only) plus one row per policy. Rows are a list so screen readers get a count. */
export function PolicyTable({ policies, load, canWrite, onOpen, onRetry }: Props) {
  return (
    <div>
      <ListHeader grid={POLICY_GRID} headings={HEADINGS} />
      <ul className="space-y-2" aria-label="Agent policies">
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
