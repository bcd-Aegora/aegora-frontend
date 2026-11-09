/**
 * Plain-language meanings for the words this console uses. One source, so a hover hint on a
 * page and the full glossary in Settings can never disagree. Explanations only: the backend
 * defines and enforces what each of these actually does.
 */
export const GLOSSARY = {
  agent: {
    term: "Agent",
    meaning: "A piece of software (often AI) that can ask Aegora to pay for something on your behalf.",
  },
  policy: {
    term: "Policy",
    meaning: "The spending rules for one agent: how much per day, how much per payment, and when a person must look first.",
  },
  "policy-version": {
    term: "Policy version",
    meaning: "Each change to a policy is saved as a new numbered version. Old versions are never edited, so you can always see which rules decided a payment.",
  },
  decision: {
    term: "Decision",
    meaning: "What Aegora says about a payment request: Allow, Review (a person decides first) or Block.",
  },
  review: {
    term: "Review",
    meaning: "The payment is paused and waits for a person. Nothing is paid until someone approves it.",
  },
  approval: {
    term: "Approval",
    meaning: "A payment a policy sent to a person. You approve or reject it, and you see the amount, provider and reason first.",
  },
  provider: {
    term: "Provider",
    meaning: "The business or service an agent is paying, such as a data or API supplier.",
  },
  verified: {
    term: "Verified provider",
    meaning: "A provider whose identity has been confirmed. A policy can refuse to pay anyone who is not verified.",
  },
  asset: {
    term: "Asset",
    meaning: "The currency being paid. In this demo it is USDC, a digital dollar, on a test network.",
  },
  network: {
    term: "Network",
    meaning: "The blockchain the payment travels on. This demo uses Base Sepolia, a practice network where no real money moves.",
  },
  anchored: {
    term: "Anchored hash",
    meaning: "A short fingerprint of a decision or policy saved on a blockchain. It proves the record was not changed later; it does not move money.",
  },
  "audit-trail": {
    term: "Audit trail",
    meaning: "The step-by-step record of what happened to a request, from the agent asking to the final outcome.",
  },
} as const;

export type GlossaryKey = keyof typeof GLOSSARY;
