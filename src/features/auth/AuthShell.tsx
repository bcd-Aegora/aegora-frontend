"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useState, type CSSProperties, type ReactNode } from "react";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import type { AuthMode as ConsoleAuthMode } from "@/lib/auth/mode";
import { AuthStage } from "./AuthStage";
import { AuthSwitch } from "./AuthSwitch";
import type { AuthActivity } from "./stageVoice";
import { COVER_MS, EBB_MS, useAuthFlight } from "./useAuthFlight";

const ActivityContext = createContext<(activity: AuthActivity) => void>(() => {});

/** Lets the form tell AERI what the visitor is doing. */
export function useAuthActivity() {
  return useContext(ActivityContext);
}

/** What carries over between sign in and sign up. Never the password. */
type AuthDraft = { workspace: string; email: string };

const DraftContext = createContext<{ draft: AuthDraft; saveDraft: (change: Partial<AuthDraft>) => void }>({
  draft: { workspace: "", email: "" },
  saveDraft: () => {},
});

export function useAuthDraft() {
  return useContext(DraftContext);
}

/**
 * Frame shared by sign in and sign up. It lives in the route group layout, so moving between the
 * two swaps only the form: AERI stays on stage, floods the frame, changes colour and comes back on
 * the other side.
 */
export function AuthShell({
  children,
  authMode = "demo",
}: {
  children: ReactNode;
  /** Server-resolved console auth mode (oidc / demo / refuse). */
  authMode?: ConsoleAuthMode;
}) {
  const pathname = usePathname();
  const mode = pathname === "/signup" ? "signup" : "login";
  const { phase, target, flown, start } = useAuthFlight(mode);
  const [draft, setDraft] = useState<AuthDraft>({ workspace: "", email: "" });
  const saveDraft = useCallback(
    (change: Partial<AuthDraft>) => setDraft((current) => ({ ...current, ...change })),
    [],
  );
  // Activity belongs to the page that reported it; a new page starts idle.
  const [report, setReport] = useState<{ path: string; activity: AuthActivity }>({
    path: pathname,
    activity: "idle",
  });
  const activity = report.path === pathname ? report.activity : "idle";
  const setActivity = useCallback(
    (value: AuthActivity) => setReport({ path: pathname, activity: value }),
    [pathname],
  );

  const stageCaption =
    authMode === "oidc" ? (
      <>
        Your rules hold. <strong>Policy decides</strong> before any payment settles.
      </>
    ) : mode === "login" ? (
      <>
        Return to the console. <strong>Policy decides</strong> every payment.
      </>
    ) : (
      <>
        Name a workspace, then set rules before agents can pay.
      </>
    );

  return (
    <main
      className="auth-split"
      data-mode={authMode === "oidc" ? "login" : mode}
      data-target={authMode === "oidc" ? "login" : target}
      data-phase={phase}
      data-flown={flown || undefined}
      data-auth={authMode}
      style={{ "--auth-cover": `${COVER_MS}ms`, "--auth-ebb": `${EBB_MS}ms` } as CSSProperties}
    >
      <span className="auth-ambient auth-ambient--a" aria-hidden="true" />
      <span className="auth-ambient auth-ambient--b" aria-hidden="true" />
      <span className="auth-ambient auth-ambient--c" aria-hidden="true" />
      <div className="auth-frame">
        <section className="auth-pane">
          <div className="auth-body">
            <Link className="auth-mark" href="/" aria-label="Aegora home">
              <BrandWordmark />
            </Link>
            <AuthSwitch mode={mode} target={target} onNavigate={start} authMode={authMode} />
            <ActivityContext.Provider value={setActivity}>
              <DraftContext.Provider value={{ draft, saveDraft }}>{children}</DraftContext.Provider>
            </ActivityContext.Provider>
          </div>
        </section>
        <AuthStage
          mode={mode}
          target={target}
          activity={activity}
          caption={stageCaption}
          organizationSignIn={authMode === "oidc"}
        />
      </div>
    </main>
  );
}
