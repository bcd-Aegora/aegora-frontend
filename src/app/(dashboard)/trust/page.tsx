import type { Metadata } from "next";
import { PlaceholderPage } from "@/features/dashboard/PlaceholderPage";

export const metadata: Metadata = { title: "Trust — Aegora" };

export default function Page() {
  return (
    <PlaceholderPage
      title="Trust"
      description="Signals about how reliable each provider and agent has been."
      capabilities={[
      "See provider reputation and past disputes next to a payment request.",
      "Understand why a request was flagged.",
      "Feed trust signals into policy rules.",
      ]}
      meanwhile={{ label: "Browse agents", href: "/agents" }}
    />
  );
}
