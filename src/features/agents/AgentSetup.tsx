import { ButtonLink, Card, SectionHeading } from "@/components/ui";
import { PaymentCheckArt, SpendingRulesArt } from "./AgentArt";
import type { SetupStep } from "./agentRules";

type Props = {
  steps: readonly SetupStep[];
  agentId: string;
  /** UX only; the backend still enforces policies:write. */
  canWriteRules: boolean;
  /** Whether this role may open the developer instructions. */
  canConnect: boolean;
};

const STATE_WORD: Record<SetupStep["state"], string> = { done: "Done", current: "Next", upcoming: "Later" };

function Mark({ state, number }: { state: SetupStep["state"]; number: number }) {
  return (
    <span
      aria-hidden="true"
      className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold tabular-nums ${
        state === "done"
          ? "bg-ok-soft text-ok-ink"
          : state === "current"
            ? "bg-brand-fill text-brand-on-fill"
            : "bg-brand-ice text-brand-muted"
      }`}
    >
      {state === "done" ? (
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        number
      )}
    </span>
  );
}

/** Where this agent is on the way to its first governed payment, and the one thing to do next. */
export function AgentSetup({ steps, agentId, canWriteRules, canConnect }: Props) {
  const current = steps.find((step) => step.state === "current");
  if (!current) return null;
  const needsRules = current.id === "rules";
  const Art = needsRules ? SpendingRulesArt : PaymentCheckArt;

  return (
    <Card tone={needsRules ? "attention" : "default"} className="flex flex-wrap items-center gap-x-8 gap-y-4">
      <Art className="hidden w-32 sm:block" />
      <div className="min-w-0 flex-1 basis-72 space-y-4">
        <SectionHeading
          title={needsRules ? "Finish setting up this agent" : "Ready for its first request"}
          hint={
            needsRules
              ? "Until it has spending rules it has no budget, and nothing it asks for can settle."
              : "Its rules are in place. Connect your code so it can ask to pay."
          }
        />
        <ol className="flex flex-col gap-3 lg:flex-row lg:gap-6">
          {steps.map((step, index) => (
            <li
              key={step.id}
              aria-current={step.state === "current" ? "step" : undefined}
              className="flex items-center gap-2.5 text-sm"
            >
              <Mark state={step.state} number={index + 1} />
              <span className={step.state === "current" ? "font-semibold text-ink" : "text-brand-muted"}>
                <span className="sr-only">{STATE_WORD[step.state]}: </span>
                {step.label}
              </span>
            </li>
          ))}
        </ol>
        {needsRules ? (
          canWriteRules ? (
            <ButtonLink href={`/policies?agent=${encodeURIComponent(agentId)}`}>Set spending rules</ButtonLink>
          ) : (
            <p className="text-sm font-semibold text-ink">Ask an owner or admin to set its rules.</p>
          )
        ) : canConnect ? (
          <ButtonLink href={`/developers?agent=${encodeURIComponent(agentId)}`}>
            Connect agent and test request
          </ButtonLink>
        ) : null}
      </div>
    </Card>
  );
}
