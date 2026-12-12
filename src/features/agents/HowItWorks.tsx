import { HowItWorksStrip, type HowItWorksStep } from "@/components/art/HowItWorksStrip";
import { CreateAgentArt, PaymentCheckArt, SpendingRulesArt } from "./AgentArt";

const STEPS: readonly HowItWorksStep[] = [
  {
    title: "Create an agent",
    text: "Give it a name. It starts active with a bounded test wallet.",
    Art: CreateAgentArt,
  },
  {
    title: "Set its spending rules",
    text: "Choose a daily budget, a per-payment limit and when a person must review.",
    Art: SpendingRulesArt,
  },
  {
    title: "It asks to pay",
    text: "Each request is checked against those rules: allow, review or block.",
    Art: PaymentCheckArt,
  },
];

/** The three-step path from nothing to a governed payment. */
export function HowItWorks({ id }: { id?: string }) {
  return <HowItWorksStrip id={id} label="How agents work" steps={STEPS} />;
}
