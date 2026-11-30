import { Button, ButtonLink, Card } from "@/components/ui";
import { SpendingRulesArt } from "./AgentArt";

type Props = {
  agentId: string;
  agentName: string;
  /** False in demo mode, where a new agent exists only on this page. */
  saved: boolean;
  canWriteRules: boolean;
  onDismiss: () => void;
};

/** Shown after creating an agent, and stays until acted on: the flow is not finished yet. */
export function NextStepCard({ agentId, agentName, saved, canWriteRules, onDismiss }: Props) {
  return (
    <Card tone="featured" className="flex flex-wrap items-center gap-x-6 gap-y-4">
      <SpendingRulesArt className="hidden w-28 sm:block" />
      <div role="status" className="min-w-0 flex-1 basis-64">
        <p className="font-display text-xl font-semibold tracking-tight break-words text-ink">
          {agentName} is created. Next: set its spending rules.
        </p>
        <p className="mt-1 text-sm leading-relaxed text-brand-muted">
          {saved
            ? "Until it has rules it has no budget, and nothing it asks for can settle."
            : "Demo only: this agent lives on this page. Connect the API to save it and give it rules."}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {saved && canWriteRules ? (
          <ButtonLink href={`/policies?agent=${encodeURIComponent(agentId)}`}>Set spending rules</ButtonLink>
        ) : null}
        <Button variant="ghost" onClick={onDismiss}>
          {saved && canWriteRules ? "Later" : "Got it"}
        </Button>
      </div>
    </Card>
  );
}
