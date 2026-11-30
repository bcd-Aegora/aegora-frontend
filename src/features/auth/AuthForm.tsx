"use client";

import { useEffect, useId, useRef, useState, useTransition, type FormEvent, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { enterDemoAction, enterDemoFormAction, signInAction, signUpAction } from "@/lib/auth/actions";
import { DEMO_LOGIN } from "@/lib/auth/demo";
import type { AuthMode } from "@/lib/auth/mode";
import { AUTH_FIELD_ORDER, signInErrors, signUpErrors, type AuthField } from "@/lib/auth/validation";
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
    title: "Sign in to your workspace",
    lede: "Open the console where agents propose payments and Aegora decides.",
    submit: "Sign in",
    submitting: "Signing in…",
    demoNote: "Demo build. No funds move.",
  },
  signup: {
    title: "Create your workspace",
    lede: "Name the workspace, set a password, then explore agents, policies, and decisions.",
    submit: "Create workspace",
    submitting: "Creating workspace…",
    demoNote: "Demo build: no account is created. The workspace name lasts for this browser session.",
  },
} as const;

/** How long the filled-in demo details stay on screen before the console opens. */
const DEMO_FILL_PAUSE_MS = 900;

/** The button that is working stays fully legible; only the other one fades. */
const BUSY = "!cursor-wait !opacity-100";

const TEXT_BUTTON =
  "inline-flex min-h-11 cursor-pointer items-center rounded-lg border-0 bg-transparent p-0 text-sm font-semibold text-brand-indigo underline underline-offset-4 hover:text-brand-indigo-hover";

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

  if (authMode === "refuse") {
    return (
      <div className="auth-sheet">
        <h1 className="auth-title">{copy.title}</h1>
        <p className="auth-lede mt-2 text-brand-muted">
          Console authentication is not configured on this server. Set the OIDC environment variables and
          redeploy.
        </p>
        {initialFailure ? (
          <Notice tone="danger" className="mt-4 !bg-bad-soft !shadow-none">
            {initialFailure}
          </Notice>
        ) : null}
      </div>
    );
  }

  if (authMode === "oidc") {
    return (
      <div className="auth-sheet">
        {signedOut ? (
          <Notice tone="success" className="mb-4 !shadow-none">
            Signed out.
          </Notice>
        ) : null}
        <h1 className="auth-title">{isSignUp ? "Join your workspace" : copy.title}</h1>
        <p className="auth-lede mt-2 text-brand-muted">
          {isSignUp
            ? "Create or use your organization account with your identity provider, then open the console."
            : "Continue with your identity provider. Aegora never sees your password."}
        </p>
        {destination ? (
          <p className="mt-2 text-sm text-brand-muted">After sign-in you will open {destination}.</p>
        ) : null}
        {initialFailure ? (
          <Notice tone="danger" className="mt-4 !bg-bad-soft !shadow-none">
            {initialFailure}
          </Notice>
        ) : null}
        <a
          href={ssoHref}
          className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-brand-indigo px-4 text-base font-semibold text-white no-underline hover:bg-brand-indigo-hover"
        >
          Continue with SSO
        </a>
        <p className="mt-3 text-center text-xs text-brand-muted">
          Demo password sign-in is disabled when OIDC is configured.
        </p>
      </div>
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
    <div className="auth-sheet">
      {signedOut ? (
        <Notice tone="success" className="mb-5 !bg-ok-soft !shadow-none">
          You’re signed out.
        </Notice>
      ) : null}

      <header className="mb-6 short:mb-3">
        <h1 className="text-[1.75rem] leading-[1.1] sm:text-[2rem] short:!text-[1.5rem]">{copy.title}</h1>
        {/* On short screens the buttons matter more than the introduction. Where you are headed stays. */}
        <p className={`mt-2.5 max-w-[40ch] text-[0.95rem] leading-normal text-pretty text-brand-muted short:mt-1.5 ${destination ? "" : "short:sr-only"}`}>
          {destination ? (
            <>
              Sign in to continue to <strong className="font-semibold text-brand-indigo">{destination}</strong>.
            </>
          ) : (
            copy.lede
          )}
        </p>
      </header>

      <form
        className="grid gap-4 short:gap-2.5"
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
          label="Work email"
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

        <div className="grid gap-2 short:gap-1.5">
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
            trailing={
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="min-h-11 min-w-14 cursor-pointer rounded-lg border-0 bg-transparent px-2 text-sm font-semibold text-brand-indigo hover:bg-brand-ice"
                onClick={() => {
                  setShowPassword((value) => !value);
                  setActivity(showPassword ? "typing" : "private");
                }}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            }
          />
          <p role="status" className="text-xs font-semibold text-warn-ink empty:hidden">
            {capsLock ? "Caps Lock is on." : ""}
          </p>
          {isSignUp ? (
            <PasswordRules id={rulesId} password={values.password} />
          ) : (
            <div className="justify-self-end">
              <button
                type="button"
                className={TEXT_BUTTON}
                aria-expanded={resetHelp}
                aria-controls={helpId}
                onClick={() => setResetHelp((open) => !open)}
              >
                Forgot password?
              </button>
            </div>
          )}
          {isSignUp ? null : (
            <p id={helpId} hidden={!resetHelp} className="rounded-xl bg-brand-ice px-3.5 py-3 text-sm leading-relaxed">
              This demo can’t reset passwords or send email. Ask your workspace owner, or continue as demo.
            </p>
          )}
        </div>

        {failure ? (
          <Notice tone="danger" className="!bg-bad-soft !shadow-none">
            {failure}
          </Notice>
        ) : null}

        <p role="alert" className="sr-only">
          {errorCount > 0 ? `${errorCount === 1 ? "1 field needs" : `${errorCount} fields need`} attention.` : ""}
        </p>

        <Button type="submit" disabled={pending !== null} className={`min-h-12 w-full !text-base short:!min-h-11 ${pending === "form" ? BUSY : ""}`}>
          {pending === "form" ? (
            <>
              <Spinner />
              {copy.submitting}
            </>
          ) : (
            copy.submit
          )}
        </Button>
      </form>

      <div className="my-4 short:my-1.5 grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-sm text-brand-muted before:h-px before:bg-brand-indigo/15 after:h-px after:bg-brand-indigo/15">
        or
      </div>

      <form action={enterDemoFormAction} onSubmit={onDemo}>
        <input type="hidden" name="next" value={next} />
        <Button
          variant="secondary"
          type="submit"
          disabled={pending !== null}
          className={`min-h-12 w-full short:!min-h-11 !bg-brand-ice !text-base !shadow-none hover:!bg-[#d8e6ff] ${pending === "demo" ? BUSY : ""}`}
        >
          {pending === "demo" ? (
            <>
              <Spinner />
              Opening demo…
            </>
          ) : (
            "Continue as demo"
          )}
        </Button>
      </form>
      <p className="mt-2 short:mt-1 short:leading-snug text-center text-xs leading-relaxed text-pretty text-brand-muted">{copy.demoNote}</p>
    </div>
  );
}
