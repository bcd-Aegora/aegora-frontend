import type { Metadata } from "next";
import { Suspense } from "react";
import { ServicesPage } from "@/features/providers/ServicesPage";

export const metadata: Metadata = { title: "Service catalog — Aegora" };

export default function Page() {
  // useSearchParams (search/filters live in the URL) needs a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <ServicesPage />
    </Suspense>
  );
}
