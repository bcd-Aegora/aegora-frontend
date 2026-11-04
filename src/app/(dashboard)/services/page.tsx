import type { Metadata } from "next";
import { PlaceholderPage } from "@/features/dashboard/PlaceholderPage";

export const metadata: Metadata = { title: "Services — Aegora" };

export default function Page() {
  return (
    <PlaceholderPage
      title="Services"
      description="Providers and endpoints your agents are allowed to pay."
      capabilities={[
      "Allow or remove a provider per workspace.",
      "See price, asset and network for each service before enabling it.",
      "Spot services no policy currently covers.",
      ]}
      meanwhile={{ label: "Open policies", href: "/policies" }}
    />
  );
}
