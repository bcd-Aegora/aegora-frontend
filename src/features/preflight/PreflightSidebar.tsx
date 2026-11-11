import { Card, DecisionBadge } from "@/components/ui";
import { demoMoney, type DemoEvidence, type DemoPolicy } from "./simulator";

type Props = {
  agent: string;
  agentId: string | null;
  policies: DemoPolicy[];
  history: DemoEvidence[];
  activeEvidenceId?: string | null;
  onOpenSnapshot: (snapshot: DemoEvidence) => void;
};

/** Working context: active agent/policy and evidence history for the Try workbench. */
export function PreflightSidebar({
  agent,
  agentId,
  policies,
  history,
  activeEvidenceId,
  onOpenSnapshot,
}: Props) {
  const policy = policies.at(-1);

  return (
    <aside className="space-y-4 xl:sticky xl:top-6" aria-label="Context and history">
      <Card className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-muted">
          Working context
        </p>
        <div>
          <h2 className="break-words text-xl font-semibold tracking-tight">
            {agent || "No agent yet"}
          </h2>
          <p className="mt-1 text-sm text-brand-muted">
            {policy ? `Active policy v${policy.version}` : "No saved policy"}
            {agentId ? (
              <>
                {" · "}
                <span className="font-mono text-xs">{agentId}</span>
              </>
            ) : null}
          </p>
        </div>
        {policy ? (
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-brand-muted">Per-request limit</dt>
              <dd className="mt-0.5 font-semibold tabular-nums">
                {demoMoney(policy.limitCents)} USDC
              </dd>
            </div>
            <div>
              <dt className="text-brand-muted">Review above</dt>
              <dd className="mt-0.5 font-semibold tabular-nums">
                {demoMoney(policy.thresholdCents)} USDC
              </dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-brand-muted">
            Finish setup to pin limits here while you try intents.
          </p>
        )}

        {policies.length > 0 ? (
          <div className="border-t border-ink/5 pt-3">
            <h3 className="text-sm font-semibold">Policy versions</h3>
            <ol className="mt-2 space-y-2 text-xs text-brand-muted">
              {[...policies].reverse().map((item) => (
                <li key={item.version} className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-semibold text-brand-indigo">v{item.version}</span>
                  <span>{item === policy ? "Active" : "Superseded"}</span>
                  <span className="tabular-nums">
                    limit {demoMoney(item.limitCents)} · review {demoMoney(item.thresholdCents)}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ) : null}
      </Card>

      <Card className="space-y-3">
        <h2 className="text-base font-semibold tracking-tight">Evidence history</h2>
        {history.length ? (
          <ol className="max-h-80 space-y-2 overflow-auto">
            {[...history].reverse().map((item, index) => {
              const ordinal = history.length - index;
              const selected = item.id === activeEvidenceId;
              return (
                <li key={`${item.id}-${ordinal}`}>
                  <button
                    type="button"
                    aria-current={selected ? "true" : undefined}
                    className={`min-h-11 w-full rounded-xl border p-2.5 text-left text-xs transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-indigo ${
                      selected
                        ? "border-ink/5 bg-brand-ice/70"
                        : "border-ink/5 hover:bg-brand-ice/50"
                    }`}
                    onClick={() => onOpenSnapshot(item)}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-semibold">
                        #{ordinal}
                        {!item.simulation ? " · API" : ""}
                      </span>
                      <DecisionBadge decision={item.decision} />
                    </span>
                    <span className="mt-1.5 block text-brand-muted tabular-nums">
                      Policy v{item.policy.version} · {demoMoney(item.intent.amountCents)}{" "}
                      {item.asset}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="text-sm text-brand-muted">
            Evaluated intents appear here so you can reopen any decision.
          </p>
        )}
      </Card>
    </aside>
  );
}
