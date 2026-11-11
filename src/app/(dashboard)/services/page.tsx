import type { Metadata } from "next";
import { ServicesPage } from "@/features/providers/ServicesPage";

export const metadata: Metadata = { title: "Service catalog — Aegora" };

export default function Page() {
  return <ServicesPage />;
}
