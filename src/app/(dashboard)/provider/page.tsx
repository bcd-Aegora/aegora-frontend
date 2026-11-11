import type { Metadata } from "next";
import { ProviderPage } from "@/features/providers/ProviderPage";

export const metadata: Metadata = { title: "Provider studio — Aegora" };

export default function Page() {
  return <ProviderPage />;
}
