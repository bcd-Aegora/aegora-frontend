import type { Metadata } from "next";
import { ProviderPage } from "@/features/providers/ProviderPage";

export const metadata: Metadata = { title: "Provider — Aegora" };

export default function Page() {
  return <ProviderPage />;
}
