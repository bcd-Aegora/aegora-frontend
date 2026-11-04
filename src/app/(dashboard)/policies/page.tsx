import type { Metadata } from "next";
import { PlaceholderPage } from "@/features/dashboard/PlaceholderPage";

export const metadata: Metadata = { title: "Policies — Aegora" };

export default function Page() {
  return (
    <PlaceholderPage
      title="Policies"
      description="Rules that decide whether an agent payment is allowed, sent for review, or blocked."
      capabilities={[
      "Create a policy and publish new versions without editing history.",
      "See which version each agent is pinned to.",
      "Preview how a sample request would resolve to ALLOW, REVIEW or BLOCK.",
      ]}
      meanwhile={{ label: "Check which agents a policy would apply to", href: "/agents" }}
    />
  );
}
