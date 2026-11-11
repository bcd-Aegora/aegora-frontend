import type { Metadata } from "next";
import { TrustPage } from "@/features/trust/TrustPage";

export const metadata: Metadata = { title: "Trust & audit — Aegora" };

export default function Page() {
  return <TrustPage />;
}
