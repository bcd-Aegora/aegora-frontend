"use client";

import { useEffect, useId, useRef, useState, useTransition, type FormEvent, type KeyboardEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { enterDemoAction, enterDemoFormAction, signInAction, signUpAction } from "@/lib/auth/actions";
import { DEMO_LOGIN } from "@/lib/auth/demo";
import type { AuthMode } from "@/lib/auth/mode";
import { AUTH_FIELD_ORDER, signInErrors, signUpErrors, type AuthField } from "@/lib/auth/validation";
import { AuthOidcPanel } from "./AuthOidcPanel";
import { AuthSignupGuide } from "./AuthSignupGuide";
import { AuthStatusFlash } from "./AuthStatusFlash";
import { TrustLockIcon } from "./authGuideIcons";
import { useAuthActivity, useAuthDraft } from "./AuthShell";
import { destinationLabel } from "./destination";
import { PasswordRules } from "./PasswordRules";

type AuthFormProps = {
  mode: "login" | "signup";
  /** Already passed through `safeNextPath` on the server. */
  next: string;
  /** Server-resolved auth mode (oidc / demo / refuse). */
  authMode: AuthMode;
  signedOut?: boolean;
  /** A failure carried over from a form post that could not report it in place. */
  initialFailure?: string | null;
};

type Pending = "form" | "demo" | null;

const COPY = {
  login: {
    title: "Welcome back",
    lede: "Sign in to manage agents, policies, and payment decisions in your workspace",
    submit: "Sign in",
    submitting: "Signing in…",
    continue: "Continue with a demo workspace",
    continuing: "Opening demo…",
    trust: "This demo session does not settle live funds",
  },
  signup: {
    title: "Create a workspace",
    lede: "A workspace is the boundary for your agents, spending rules, and payment decisions",
    submit: "Create workspace",
    submitting: "Creating…",
    continue: "Continue with a demo workspace",
    continuing: "Opening demo…",
    trust: "This demo session does not settle live funds",
  },
} as const;

const OIDC_COPY = {
  title: "Welcome back",
  lede: "Continue to the payment console with your organization account.",
  cta: "Sign in",
} as const;

/** How long the filled-in demo details stay on screen before the console opens. */
const DEMO_FILL_PAUSE_MS = 900;

/** The button that is working stays fully legible; only the other one fades. */
const BUSY = "!cursor-wait !opacity-100";

function Spinner() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4 motion-safe:animate-spin" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="8" cy="8" r="6" opacity="0.3" />
      <path d="M14 8a6 6 0 0 0-6-6" />
    </svg>
  );
}

export function AuthForm({
  mode,
  next,
  authMode,
  signedOut = false,
  initialFailure = null,
}: AuthFormProps) {
  const setActivity = useAuthActivity();
  const { draft, saveDraft } = useAuthDraft();
  const copy = COPY[mode];
  const isSignUp = mode === "signup";
  const destination = isSignUp ? null : destinationLabel(next);
  const ssoHref = `/auth/login?next=${encodeURIComponent(next)}`;

  // Hooks must run unconditionally (authMode early returns come after).
  const rulesId = useId();
  const helpId = useId();
  const workspaceRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const [values, setValues] = useState(() => ({ ...draft, password: "" }));
  const [attempted, setAttempted] = useState(false);
  const [pending, setPending] = useState<Pending>(null);
  const [failure, setFailure] = useState<string | null>(initialFailure);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [resetHelp, setResetHelp] = useState(false);
  const [, startTransition] = useTransition();

  // Errors appear after a first attempt, then follow the typing so a fixed field clears at once.
  const errorsFor = isSignUp ? signUpErrors : signInErrors;
  const errors = attempted ? errorsFor(values) : {};
  const errorCount = Object.keys(errors).length;

  // Start in the first field on pointer devices. On touch screens this would open the keyboard unasked.
  useEffect(() => {
    if (authMode !== "demo") return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    (isSignUp ? workspaceRef : emailRef).current?.focus({ preventScroll: true });
  }, [authMode, isSignUp]);

  // Sign in ↔ sign up carries workspace and email; never the password. Adjusting state during render
  // (not in an effect) avoids an extra render pass; it only runs when the saved draft actually changed.
  const [seenDraft, setSeenDraft] = useState({ workspace: draft.workspace, email: draft.email });
  if (seenDraft.workspace !== draft.workspace || seenDraft.email !== draft.email) {
    setSeenDraft({ workspace: draft.workspace, email: draft.email });
    setValues((current) => ({
      ...current,
      workspace: draft.workspace,
      email: draft.email,
    }));
  }

  if (authMode === "refuse") {
    return (
      <div className="auth-sheet">
        <header className="auth-sheetHeader">
          <p className="auth-kicker">Console</p>
          <h1 className="auth-title">Sign-in is not configured</h1>
          <span className="auth-sheetRule" aria-hidden="true" />
          <p className="auth-lede">
            Ask your administrator to complete console setup, then try again
          </p>
        </header>
        {initialFailure ? (
          <Notice tone="danger" className="mt-5 !bg-bad-soft !shadow-none">
            {initialFailure}
          </Notice>
        ) : null}
        <div className="auth-oidcBody">
          <ButtonLink href="/" variant="secondary" className="min-h-12 w-full !text-base">
            Return home
          </ButtonLink>
        </div>
      </div>
    );
  }

  if (authMode === "oidc") {
    return (
      <AuthOidcPanel
        title={OIDC_COPY.title}
        lede={OIDC_COPY.lede}
        cta={OIDC_COPY.cta}
        ssoHref={ssoHref}
        destination={destination}
        signedOut={signedOut}
        initialFailure={initialFailure}
      />
    );
  }

  const set = (field: AuthField) => (event: { target: { value: string } }) => {
    const { value } = event.target;
    setValues((current) => ({ ...current, [field]: value }));
    if (field !== "password") saveDraft({ [field]: value });
    setActivity(field === "password" && showPassword ? "private" : "typing");
  };

  /** Both entry paths share pending, redirect and failure handling. */
  const enter = (kind: Exclude<Pending, null>, request: () => Promise<{ error: string } | void>) => {
    setPending(kind);
    setFailure(null);
    startTransition(async () => {
      try {
        const result = await request();
        if (result?.error) {
          setFailure(result.error);
          setActivity("error");
          setPending(null);
        }
      } catch (error) {
        // A successful sign-in redirects by throwing; let the router handle that one.
        const digest = (error as { digest?: unknown } | null)?.digest;
        if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) throw error;
        // Anything else is a failed request. Without this the button would say "Signing in…" forever.
        setFailure("Could not reach the server. You are not signed in. Check your connection and try again.");
        setActivity("error");
        setPending(null);
      }
    });
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const found = errorsFor(values);
    const firstInvalid = AUTH_FIELD_ORDER.find((field) => found[field]);
    if (firstInvalid) {
      setAttempted(true);
      setFailure(null);
      // Focus first: focusing reports "typing", and the error mood must win.
      const fields = { workspace: workspaceRef, email: emailRef, password: passwordRef };
      fields[firstInvalid].current?.focus();
      setActivity("error");
      return;
    }
    const payload = new FormData(event.currentTarget);
    payload.set("next", next);
    enter("form", () => (isSignUp ? signUpAction(payload) : signInAction(payload)));
  };

  /** Fills the form with the demo details, so the visitor sees what is used, then opens the console. */
  const onDemo = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const payload = new FormData(event.currentTarget);
    setValues({
      workspace: DEMO_LOGIN.workspaceName,
      email: DEMO_LOGIN.email,
      password: DEMO_LOGIN.password,
    });
    setAttempted(false);
    enter("demo", async () => {
      await new Promise((resolve) => setTimeout(resolve, DEMO_FILL_PAUSE_MS));
      return enterDemoAction(payload);
    });
  };

  const trackCapsLock = (event: KeyboardEvent<HTMLInputElement>) => {
    setCapsLock(event.getModifierState("CapsLock"));
  };

  return (
    <div className="auth-sheet auth-sheet--demo" data-pending={pending ?? undefined}>
      <AuthStatusFlash signedOut={signedOut} />

      <div className="auth-card">
      <header className="auth-sheetHeader">
        <p className="auth-kicker">{isSignUp ? "New workspace" : "Sign in"}</p>
        <h1 className="auth-title">{copy.title}</h1>
        <span className="auth-sheetRule" aria-hidden="true" />
        <p className="auth-lede">
          {destination ? (
            <>
              After signing in you will continue to{" "}
              <strong className="font-semibold text-brand-indigo">{destination}</strong>
            </>
          ) : (
            copy.lede
          )}
        </p>
      </header>

      {isSignUp ? <AuthSignupGuide /> : null}

      <form
        className="auth-demoForm"
        onSubmit={onSubmit}
        noValidate
        aria-busy={pending === "form"}
        onFocusCapture={(event) => {
          if (!(event.target instanceof HTMLInputElement)) return;
          setActivity(event.target.name === "password" && showPassword ? "private" : "typing");
        }}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setActivity("idle");
        }}
      >
        {isSignUp ? (
          <Field
            ref={workspaceRef}
            appearance="outlined"
            className="short:!min-h-11"
            label="Workspace name"
            name="workspace"
            type="text"
            autoComplete="organization"
            placeholder="Northwind finance"
            hint="Visible to people you invite to this workspace later"
            value={values.workspace}
            onChange={set("workspace")}
            error={errors.workspace}
            readOnly={pending !== null}
            required
          />
        ) : null}

        <Field
          ref={emailRef}
          appearance="outlined"
          className="short:!min-h-11"
          label="Email"
          name="email"
          type="email"
          autoComplete={isSignUp ? "email" : "username"}
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="you@company.com"
          value={values.email}
          onChange={set("email")}
          error={errors.email}
          readOnly={pending !== null}
          required
        />

        <div className="auth-passwordBlock">
          <Field
            ref={passwordRef}
            appearance="outlined"
            label="Password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete={isSignUp ? "new-password" : "current-password"}
            autoCapitalize="none"
            spellCheck={false}
            value={values.password}
            onChange={set("password")}
            onKeyDown={trackCapsLock}
            onKeyUp={trackCapsLock}
            onBlur={() => setCapsLock(false)}
            error={errors.password}
            aria-describedby={isSignUp ? rulesId : undefined}
            readOnly={pending !== null}
            required
            className="pr-20 short:!min-h-11"
            labelAction={
              isSignUp ? null : (
                <button
                  type="button"
                  className="auth-inlineLink"
                  aria-expanded={resetHelp}
                  aria-controls={helpId}
                  onClick={() => setResetHelp((open) => !open)}
                >
                  Forgot?
                </button>
              )
            }
            trailing={
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="auth-showPass"
                onClick={() => {
                  setShowPassword((value) => !value);
                  setActivity(showPassword ? "typing" : "private");
                }}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            }
          />
          <p role="status" className="auth-capsHint empty:hidden">
            {capsLock ? "Caps Lock is on" : ""}
          </p>
          {isSignUp ? <PasswordRules id={rulesId} password={values.password} /> : null}
          {isSignUp ? null : (
            <p id={helpId} hidden={!resetHelp} className="auth-helpCallout">
              Password reset is not available here. Contact your workspace owner, or continue with the demo
              below.
            </p>
          )}
        </div>

        {failure ? (
          <Notice tone="danger" className="auth-notice !bg-bad-soft !shadow-none">
            {failure}
          </Notice>
        ) : null}

        <p role="alert" className="sr-only">
          {errorCount > 0 ? `${errorCount === 1 ? "1 field needs" : `${errorCount} fields need`} attention.` : ""}
        </p>

        <Button
          type="submit"
          disabled={pending !== null}
          className={`auth-cta auth-cta--primary auth-primaryCta min-h-12 w-full !text-base short:!min-h-11 ${pending === "form" ? BUSY : ""}`}
        >
          {pending === "form" ? (
            <>
              <Spinner />
              {copy.submitting}
            </>
          ) : (
            copy.submit
          )}
        </Button>
        <p className="auth-softHint">
          <TrustLockIcon />
          <span>{copy.trust}</span>
        </p>
      </form>

      <div className="auth-demoOr" aria-hidden="true" />

      <form className="auth-demoQuick" action={enterDemoFormAction} onSubmit={onDemo}>
        <input type="hidden" name="next" value={next} />
        <button
          type="submit"
          disabled={pending !== null}
          className={`auth-cta auth-cta--ghost auth-continueLink ${pending === "demo" ? BUSY : ""}`}
          aria-busy={pending === "demo" || undefined}
        >
          {pending === "demo" ? (
            <>
              <Spinner />
              {copy.continuing}
            </>
          ) : (
            copy.continue
          )}
        </button>
      </form>

      <ul className="auth-assure" aria-label="Decision labels">
        <li>ALLOW</li>
        <li>REVIEW</li>
        <li>BLOCK</li>
      </ul>
      </div>
    </div>
  );
}
