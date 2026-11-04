"use client";

import { useState } from "react";
import { AuthForm } from "./AuthForm";
import { AuthStage } from "./AuthStage";

type AuthShellProps = {
  mode: "login" | "signup";
};

export function AuthShell({ mode }: AuthShellProps) {
  const [activity, setActivity] = useState<"idle" | "typing" | "private">("idle");
  return (
    <main className="auth-split" data-mode={mode}>
      <AuthForm mode={mode} onActivity={setActivity} />
      <AuthStage
        activity={activity}
        caption={
          mode === "login" ? (
            <>
              The agent proposes. <strong>Aegora decides.</strong>
            </>
          ) : (
            <>
              Allow. Review. <strong>Block.</strong>
            </>
          )
        }
      />
    </main>
  );
}
