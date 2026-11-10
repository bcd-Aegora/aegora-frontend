import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/features/auth/AuthShell";

export const metadata: Metadata = {
  title: "Create a workspace — Aegora",
};

export default function SignupPage() {
  return (
    <Suspense fallback={<main className="auth-split" aria-busy="true" />}>
      <AuthShell mode="signup" />
    </Suspense>
  );
}
