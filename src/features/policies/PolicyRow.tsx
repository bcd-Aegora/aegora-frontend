import { Button, Monogram, ROW_INTERACTIVE, ROW_SURFACE, StatusBadge, type StatusTone } from "@/components/ui";
import { useRef, type ReactNode } from "react";
import { hasPolicy, type RowState } from "./policyListing";
import type { AgentPolicy } from "./types";

/** Eight columns on desktop; on mobile the row stacks and the limit cells are hidden. */
export const POLICY_GRID =
  "md:grid md:grid-cols-[minmax(0,2.8fr)_minmax(5.5rem,auto)_minmax(6.5rem,auto)_repeat(3,minmax(0,1fr))_minmax(7rem,auto)_auto] md:items-center md:gap-4";

const AGENT_TONE: Record<AgentPolicy["agentStatus"], StatusTone> = {
  ACTIVE: "success",
  PAUSED: "warning",
  REVOKED: "danger",
};
const AGENT_LABEL: Record<AgentPolicy["agentStatus"], string> = {
  ACTIVE: "Active",
  PAUSED: "Paused",
  REVOKED: "Revoked",
};

type Props = {
  policy: AgentPolicy;
  state: RowState | undefined;
  /** UX only; the backend still enforces policies:write. */
  canWrite: boolean;
  onOpen: (policy: AgentPolicy, trigger: HTMLElement) => void;
  onRetry: (agentId: string) => void;
};

function Money({ label, value, asset, network }: { label: string; value: string; asset: string; network: string }) {
  return (
    <div className="hidden md:block">
      <p className="text-sm font-semibold tabular-nums">
        <span className="sr-only">{label}: </span>
        {value} {asset}
      </p>
      <p className="text-xs text-brand-muted">{network}</p>
    </div>
  );
}

/** One agent's policy summary. The button is the single keyboard stop; a click on the row does the same. */
export function PolicyRow({ policy, state, canWrite, onOpen, onRetry }: Props) {
  const current = policy.versions[0];
  const resolved = state === undefined;
  const real = resolved && hasPolicy(policy);
  const editable = canWrite && policy.agentStatus !== "REVOKED";
  /* The action button is the focus target, so a drawer that closes can return focus to it. */
  const actionRef = useRef<HTMLButtonElement>(null);

  let version: ReactNode;
  if (state?.kind === "loading") {
    version = <span className="text-sm text-brand-muted">Loading…</span>;
  } else if (state?.kind === "failed") {
    version = <StatusBadge tone="danger">Couldn&apos;t load</StatusBadge>;
  } else if (!real) {
    version = <StatusBadge tone="warning">No policy</StatusBadge>;
  } else {
    version = (
      <StatusBadge tone={current.status === "ACTIVE" ? "success" : "neutral"}>
        {`v${current.version} ${current.status === "ACTIVE" ? "active" : "retired"}`}
      </StatusBadge>
    );
  }

  const actionLabel =
    state?.kind === "failed" ? "Retry" : !real ? (editable ? "Publish first policy" : "View") : "Review";

  return (
    <li
      aria-busy={state?.kind === "loading"}
      onClick={(event) => {
        if (state?.kind === "loading" || state?.kind === "failed") return;
        if ((event.target as HTMLElement).closest("button")) return;
        const trigger = actionRef.current;
        if (!trigger) return;
        onOpen(policy, trigger);
      }}
      className={`${ROW_SURFACE} ${state ? "" : ROW_INTERACTIVE} ${POLICY_GRID}`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <Monogram name={policy.agentName} />
        <div className="min-w-0">
          <p className="truncate font-semibold tracking-tight">{policy.agentName}</p>
          <p className="truncate font-mono text-xs text-brand-muted">{policy.agentId}</p>
        </div>
      </div>
      <div className="mt-2 md:mt-0">
        <StatusBadge tone={AGENT_TONE[policy.agentStatus]}>{AGENT_LABEL[policy.agentStatus]}</StatusBadge>
      </div>
      <div className="mt-2 md:mt-0">{version}</div>

      {real ? (
        <>
          <div className="mt-2 md:hidden">
            <p className="text-sm tabular-nums">
              Daily {current.rules.dailyBudget} {current.rules.asset} · {current.rules.network}
            </p>
          </div>
          <Money
            label="Daily budget"
            value={current.rules.dailyBudget}
            asset={current.rules.asset}
            network={current.rules.network}
          />
          <Money
            label="Per-transaction max"
            value={current.rules.perTxMax}
            asset={current.rules.asset}
            network={current.rules.network}
          />
          <Money
            label="Review above"
            value={current.rules.approvalThreshold}
            asset={current.rules.asset}
            network={current.rules.network}
          />
          <p className="hidden text-sm md:block">
            <span className="sr-only">Evidence: </span>
            {current.anchored ? "On-chain" : "Not committed"}
          </p>
        </>
      ) : (
        <>
          {[0, 1, 2, 3].map((i) => (
            <p key={i} aria-hidden="true" className="hidden text-sm text-brand-muted md:block">
              —
            </p>
          ))}
        </>
      )}

      <div className="mt-3 md:mt-0 md:justify-self-end">
        <Button
          ref={actionRef}
          variant="secondary"
          className="w-full md:w-auto"
          disabled={state?.kind === "loading"}
          aria-label={`${actionLabel} for ${policy.agentName}`}
          onClick={(event) => {
            if (state?.kind === "failed") {
              onRetry(policy.agentId);
              return;
            }
            onOpen(policy, event.currentTarget);
          }}
        >
          {actionLabel}
          {actionLabel === "Publish first policy" ? "…" : ""}
        </Button>
      </div>
    </li>
  );
}
