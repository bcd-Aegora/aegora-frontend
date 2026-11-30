import type { Metadata } from "next";
import { AuthForm } from "@/features/auth/AuthForm";
import { safeNextPath, sessionFailureMessage } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Sign in — Aegora",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { next, signedOut, error } = await searchParams;
  return (
    <AuthForm
      mode="login"
      next={safeNextPath(typeof next === "string" ? next : null)}
      signedOut={signedOut === "1"}
      initialFailure={sessionFailureMessage(error)}
    />
  );
}
