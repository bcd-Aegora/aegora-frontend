import type { Metadata } from "next";
import { PlaceholderPage } from "@/features/dashboard/PlaceholderPage";

export const metadata: Metadata = { title: "Provider — Aegora" };

export default function Page() {
  return (
    <PlaceholderPage
      title="Provider"
      description="The console for service providers receiving agent payments."
      capabilities={[
      "List services and prices you accept payment for.",
      "See incoming payments and settlement status.",
      "Manage the wallet that receives funds.",
      ]}
    />
  );
}
