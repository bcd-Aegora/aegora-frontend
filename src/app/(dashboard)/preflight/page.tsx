import type { Metadata } from "next";
import { PreflightPage } from "@/features/preflight/PreflightPage";

export const metadata: Metadata = { title: "Policy simulator — Aegora" };

export default function Page() {
  return <PreflightPage />;
}
