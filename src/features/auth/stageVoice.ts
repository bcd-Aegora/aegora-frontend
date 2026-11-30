import type { AeriMood } from "@/components/aeri/types";

/** What the visitor is doing in the form, as far as AERI needs to know. */
export type AuthActivity = "idle" | "typing" | "private" | "error";

/**
 * The three public decisions, as a taste of the product before signing in. Illustration only: the
 * backend makes every real decision.
 */
export const VERDICTS = {
  allow: { label: "Allow", mood: "happy", line: "Within policy. The payment can go ahead." },
  review: { label: "Review", mood: "calm", line: "Held until a person approves it." },
  block: { label: "Block", mood: "shut", line: "Stopped. Nothing is paid." },
} as const satisfies Record<string, { label: string; mood: AeriMood; line: string }>;

export type Verdict = keyof typeof VERDICTS;

type StageState = {
  activity: AuthActivity;
  /** The decision the visitor is trying out, if any. */
  verdict: Verdict | null;
  /** AERI was just tapped. */
  greeting: boolean;
};

/** AERI's face and the line under the stage. A form problem always outranks play. */
export function stageVoice({ activity, verdict, greeting }: StageState): { mood: AeriMood; line: string } {
  if (activity === "error") return { mood: "calm", line: "Almost. Check the message, then try again." };

  const mood = verdict ? VERDICTS[verdict].mood : greeting ? "happy" : "idle";
  if (activity === "private") return { mood, line: "I’ll look away while your password is visible." };
  if (verdict) return { mood, line: VERDICTS[verdict].line };
  if (activity === "typing") return { mood, line: "Take your time. I’m right here." };
  if (greeting) return { mood, line: "Hello, human. Lovely to meet you." };
  return { mood, line: "Tap a decision, or tap AERI to say hello." };
}
