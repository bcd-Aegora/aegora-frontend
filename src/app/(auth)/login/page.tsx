import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/features/auth/AuthShell";

export const metadata: Metadata = {
  title: "Sign in — Aegora",
};

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <AuthShell mode="login" />
    </Suspense>
  );
}
