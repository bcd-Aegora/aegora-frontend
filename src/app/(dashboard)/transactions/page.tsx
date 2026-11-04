import type { Metadata } from "next";
import { PlaceholderPage } from "@/features/dashboard/PlaceholderPage";

export const metadata: Metadata = { title: "Transactions — Aegora" };

export default function Page() {
  return (
    <PlaceholderPage
      title="Transactions"
      description="The full timeline of every payment request, from proposal to settlement."
      capabilities={[
      "Follow one request through proposed, decided, reviewed and settled.",
      "Filter by agent, provider, decision or network.",
      "Open the policy version that decided each request.",
      ]}
      meanwhile={{ label: "Check agent status", href: "/agents" }}
    />
  );
}
