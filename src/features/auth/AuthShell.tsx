"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useState, type CSSProperties, type ReactNode } from "react";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import { AuthStage } from "./AuthStage";
import { AuthSwitch } from "./AuthSwitch";
import type { AuthActivity } from "./stageVoice";
import { COVER_MS, useAuthFlight } from "./useAuthFlight";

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
export function AuthShell({ children }: { children: ReactNode }) {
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

  return (
    <main
      className="auth-split"
      data-mode={mode}
      data-target={target}
      data-phase={phase}
      data-flown={flown || undefined}
      style={{ "--auth-cover": `${COVER_MS}ms` } as CSSProperties}
    >
      <section className="auth-pane">
        <div className="auth-paneTop">
          <Link className="auth-mark" href="/" aria-label="Aegora home">
            <BrandWordmark />
          </Link>
          <Link className="auth-back" href="/">
            Back to home
          </Link>
        </div>
        <div className="auth-body">
          <AuthSwitch mode={mode} target={target} onNavigate={start} />
          <ActivityContext.Provider value={setActivity}>
            <DraftContext.Provider value={{ draft, saveDraft }}>{children}</DraftContext.Provider>
          </ActivityContext.Provider>
        </div>
      </section>
      <AuthStage
        mode={mode}
        target={target}
        activity={activity}
        caption={
          mode === "login" ? (
            <>
              Return to the console. <strong>Aegora decides.</strong>
            </>
          ) : (
            <>
              Start with boundaries. <strong>Aegora decides.</strong>
            </>
          )
        }
      />
    </main>
  );
}
