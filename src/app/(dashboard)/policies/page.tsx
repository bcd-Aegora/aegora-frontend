import type { Metadata } from "next";
import { PoliciesPage } from "@/features/policies/PoliciesPage";

export const metadata: Metadata = { title: "Policies — Aegora" };

export default function Page() {
  return <PoliciesPage />;
}
