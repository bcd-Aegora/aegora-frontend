import { Card } from "@/components/ui";
import { demoMoney, type DemoEvidence, type DemoPolicy } from "./simulator";

type Props = {
  agent: string;
  agentId: string | null;
  policies: DemoPolicy[];
  history: DemoEvidence[];
  onOpenSnapshot: (snapshot: DemoEvidence) => void;
};

/** Working context, policy versions and evidence history shown beside the guided steps. */
export function PreflightSidebar({ agent, agentId, policies, history, onOpenSnapshot }: Props) {
  const policy = policies.at(-1);
  return (
    <aside className="space-y-4" aria-label="Context and history">
      <Card className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-muted">
          Your working context
        </p>
        <h2 className="break-words text-xl">{agent || "No agent yet"}</h2>
        <p className="text-sm text-brand-muted">
          {policy ? `Active policy v${policy.version}` : "No saved policy"}
          {agentId ? ` · ${agentId}` : ""}
        </p>
        {policy && (
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-brand-muted">Per-request limit</dt>
              <dd className="font-semibold">{demoMoney(policy.limitCents)} USDC</dd>
            </div>
            <div>
              <dt className="text-brand-muted">Human review above</dt>
              <dd className="font-semibold">{demoMoney(policy.thresholdCents)} USDC</dd>
            </div>
          </dl>
        )}
      </Card>
      <Card className="space-y-3">
        <h2 className="text-lg">Policy versions</h2>
        {policies.length ? (
          <ol className="space-y-3 text-sm">
            {policies.map((item) => (
              <li key={item.version} className="border-t border-brand-indigo/10 pt-3">
                <strong>v{item.version}</strong> · {item === policy ? "Active" : "Superseded"}
                <p className="mt-1 text-xs text-brand-muted">
                  Limit {demoMoney(item.limitCents)} / review above {demoMoney(item.thresholdCents)}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-brand-muted">Save your first policy to begin.</p>
        )}
      </Card>
      <Card className="space-y-3">
        <h2 className="text-lg">Evidence snapshots</h2>
        {history.length ? (
          <ol className="max-h-72 space-y-2 overflow-auto">
            {history.map((item, index) => (
              <li key={`${item.id}-${index}`}>
                <button
                  type="button"
                  className="min-h-11 w-full rounded-lg border border-brand-indigo/10 p-2 text-left text-xs hover:bg-brand-ice/50 focus-visible:outline-2 focus-visible:outline-brand-indigo"
                  onClick={() => onOpenSnapshot(item)}
                >
                  <span className="font-semibold">
                    Snapshot {index + 1} · {item.decision}
                    {!item.simulation ? " · API" : ""}
                  </span>
                  <span className="mt-1 block">
                    Policy v{item.policy.version} · {demoMoney(item.intent.amountCents)} {item.asset}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-brand-muted">Your first evaluated intent will appear here.</p>
        )}
      </Card>
    </aside>
  );
}
