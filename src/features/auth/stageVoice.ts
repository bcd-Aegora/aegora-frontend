import type { AeriMood } from "@/components/aeri/types";

/** What the visitor is doing in the form, as far as AERI needs to know. */
export type AuthActivity = "idle" | "typing" | "private" | "error";

type StageState = {
  activity: AuthActivity;
  /** AERI was just tapped. */
  greeting: boolean;
};

/** AERI's face and the line under the stage. A form problem always outranks play. */
export function stageVoice({ activity, greeting }: StageState): { mood: AeriMood; line: string } {
  if (activity === "error") return { mood: "calm", line: "Almost. Check the message, then try again." };
  if (activity === "private") {
    return { mood: greeting ? "happy" : "idle", line: "I’ll look away while your password is visible." };
  }
  if (activity === "typing") {
    return { mood: greeting ? "happy" : "idle", line: "Take your time. I’m right here." };
  }
  if (greeting) return { mood: "happy", line: "Hello, human. Lovely to meet you." };
  return { mood: "idle", line: "Tap AERI to say hello." };
}
