import type { Metadata } from "next";
import { PlaceholderPage } from "@/features/dashboard/PlaceholderPage";

export const metadata: Metadata = { title: "Approvals — Aegora" };

export default function Page() {
  return (
    <PlaceholderPage
      title="Approvals"
      description="The review queue for payments a policy sent to a human."
      capabilities={[
      "Open a REVIEW request and see the amount, asset and network, provider and the rule that triggered review.",
      "Approve or reject with a reason that is kept in the audit trail.",
      "Know that nothing settles until a reviewer decides.",
      ]}
      meanwhile={{ label: "Review agents that can raise requests", href: "/agents" }}
    />
  );
}
