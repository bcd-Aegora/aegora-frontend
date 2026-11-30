import { Button, Card } from "@/components/ui";
import { SpendingRulesArt } from "./AgentArt";

type Props = {
  active: number;
  total: number;
  /** Agents known to have no spending rules. */
  missingRules: number;
  /** True while only those agents are listed. */
  showingMissing: boolean;
  onShowMissing: () => void;
  /** Why the count of missing rules may be incomplete, if it is. */
  rulesGap: "loading" | "failed" | null;
};

/**
 * The one answer the page owes first: who can ask to pay, and what still needs doing. Counts come
 * straight from the loaded list; money and decisions stay with the backend.
 */
export function AgentOverview({ active, total, missingRules, showingMissing, onShowMissing, rulesGap }: Props) {
  const headline =
    active === 0 ? (
      "No agent can ask to pay."
    ) : (
      <>
        <span className="tabular-nums">{active}</span> of <span className="tabular-nums">{total}</span>{" "}
        {total === 1 ? "agent" : "agents"} can ask to pay.
      </>
    );

  return (
    <Card tone={missingRules > 0 ? "attention" : "default"} className="flex flex-wrap items-center gap-x-5 gap-y-3 sm:!py-3.5">
      {missingRules > 0 ? <SpendingRulesArt className="hidden w-16 sm:block" /> : null}
      <div className="min-w-0 flex-1 basis-64">
        <p className="font-display text-lg leading-snug font-semibold tracking-tight text-balance text-brand-indigo sm:text-xl">
          {headline}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-brand-muted">
          {missingRules > 0
            ? `${missingRules} ${missingRules === 1 ? "has" : "have"} no spending rules yet, so nothing ${
                missingRules === 1 ? "it asks" : "they ask"
              } for can settle.`
            : rulesGap === "loading"
              ? "Checking spending rules…"
              : rulesGap === "failed"
                ? "Some spending rules couldn't load. Retry them in the list below."
                : "Every request is still checked against its rules before anything settles."}
        </p>
      </div>
      {missingRules > 0 && !showingMissing ? (
        <Button variant="secondary" onClick={onShowMissing}>
          Show {missingRules === 1 ? "that agent" : `those ${missingRules}`}
        </Button>
      ) : null}
    </Card>
  );
}
