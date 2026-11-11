"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import { enterDemoAction, signInAction, signUpAction } from "@/lib/auth/actions";
import { DEMO_LOGIN } from "@/lib/auth/demo";
import { safeNextPath } from "@/lib/auth/session";
import { validateSignIn, validateSignUp } from "@/lib/auth/validation";
import { FormEvent, useId, useState } from "react";

type AuthFormProps = {
  mode: "login" | "signup";
  onActivity?: (activity: "idle" | "typing" | "private" | "error") => void;
};

type Note = { tone: "error" | "info"; text: string } | null;

const inputClass =
  "auth-input min-h-12 w-full rounded-xl border border-[#cbd2e4] bg-white px-4 py-3 text-base text-ink shadow-[inset_0_1px_2px_#192b780c] outline-none transition placeholder:text-brand-muted/70 focus:border-[#5267ba] focus:shadow-[0_0_0_3px_#5267ba24] aria-[invalid=true]:border-bad sm:text-[0.95rem]";

export function AuthForm({ mode, onActivity }: AuthFormProps) {
  const searchParams = useSearchParams();
  const passwordId = useId();
  const noteId = useId();
  const [showPassword, setShowPassword] = useState(false);
  const [note, setNote] = useState<Note>(null);
  const [pending, setPending] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [workspace, setWorkspace] = useState("");
  const [rules, setRules] = useState({ length: false, letter: false, number: false });

  const next = safeNextPath(searchParams.get("next"));

  // After a failed check, mark the fields that need attention so the cue is not colour or one banner alone.
  const failed = note?.tone === "error";
  const invalid = {
    workspace: failed && mode === "signup" && workspace.trim().length === 0,
    email: failed && !/^\S+@\S+\.\S+$/.test(email.trim()),
    password: failed && (mode === "login" ? password.length === 0 : password.length < 10),
  };
  const describedBy = failed ? noteId : undefined;

  const syncRules = (value: string) => {
    if (mode !== "signup") return;
    setRules({
      length: value.length >= 10,
      letter: /[a-z]/i.test(value),
      number: /\d/.test(value),
    });
  };

  const fillDemo = () => {
    setEmail(DEMO_LOGIN.email);
    setPassword(DEMO_LOGIN.password);
    if (mode === "signup") setWorkspace(DEMO_LOGIN.workspaceName);
    syncRules(DEMO_LOGIN.password);
    setNote({ tone: "info", text: "Demo credentials filled. Sign in, or use Continue as demo." });
    onActivity?.("typing");
  };

  const onForgot = () => {
    setNote({
      tone: "info",
      text: "Password reset stays with the workspace owner. This draft does not send mail.",
    });
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setNote(null);

    const validationError =
      mode === "login"
        ? validateSignIn({ email, password })
        : validateSignUp({ email, password, workspace });
    if (validationError) {
      setNote({ tone: "error", text: validationError });
      onActivity?.("error");
      setPending(false);
      return;
    }

    const payload = new FormData();
    payload.set("email", email);
    payload.set("password", password);
    payload.set("next", next);
    if (mode === "signup") payload.set("workspace", workspace);

    try {
      const result = mode === "login" ? await signInAction(payload) : await signUpAction(payload);
      if (result?.error) {
        setNote({ tone: "error", text: result.error });
        onActivity?.("error");
        setPending(false);
      }
    } catch (error) {
      // A successful sign-in redirects by throwing; let the router handle that one.
      const digest = (error as { digest?: unknown } | null)?.digest;
      if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) throw error;
      // Anything else is a failed request. Without this the button would say "Signing in…" forever.
      setNote({ tone: "error", text: "Could not reach the server. You are not signed in. Check your connection and try again." });
      onActivity?.("error");
      setPending(false);
    }
  };

  return (
    <section className="auth-pane">
      <div className="auth-paneTop">
        <Link className="auth-mark" href="/" aria-label="Aegora home">
          <BrandWordmark />
        </Link>
        <Link className="auth-back" href="/">
          Back to home
        </Link>
      </div>

      <div className="auth-sheet">
        <header className="auth-intro">
          <h1>{mode === "login" ? "Sign in to your workspace" : "Create your workspace"}</h1>
          <p className="auth-lede">
            {mode === "login"
              ? "Open the console where agents propose payments and Aegora decides."
              : "Name the workspace, set a password, then explore agents, policies, and decisions."}
          </p>
        </header>

        <div className="auth-demoCard">
          <div className="auth-demoCopy">
            <strong>{mode === "login" ? "Try the demo" : "Prefer a guided tour?"}</strong>
            <p>
              {mode === "login" ? (
                <>
                  <code>{DEMO_LOGIN.email}</code>
                  <span className="auth-demoSep" aria-hidden="true">
                    ·
                  </span>
                  <code>{DEMO_LOGIN.password}</code>
                </>
              ) : (
                "Skip account creation and explore the console with sample data."
              )}
            </p>
          </div>
          <div className="auth-demoActions">
            {mode === "login" ? (
              <button type="button" className="auth-demoFill" onClick={fillDemo}>
                Fill fields
              </button>
            ) : null}
            <form action={enterDemoAction}>
              <input type="hidden" name="next" value={next} />
              <button type="submit" className="auth-demoGo">
                Continue as demo
              </button>
            </form>
          </div>
        </div>

        <div className="auth-divider" role="separator" aria-label="Or continue with email">
          <span>or continue with email</span>
        </div>

        <form
          className="auth-form"
          onSubmit={onSubmit}
          noValidate
          aria-busy={pending}
          aria-describedby={note ? noteId : undefined}
          onFocusCapture={(event) => {
            const field = event.target;
            onActivity?.(
              field instanceof HTMLInputElement && field.name === "password" && showPassword
                ? "private"
                : "typing",
            );
          }}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onActivity?.("idle");
          }}
        >
          {mode === "signup" ? (
            <label className="auth-label">
              Workspace name
              <input
                className={inputClass}
                name="workspace"
                type="text"
                autoComplete="organization"
                placeholder="Northwind finance"
                aria-invalid={invalid.workspace || undefined}
                aria-describedby={describedBy}
                value={workspace}
                onChange={(event) => setWorkspace(event.target.value)}
                required
                autoFocus
              />
            </label>
          ) : null}

          <label className="auth-label">
            Work email
            <input
              className={inputClass}
              name="email"
              type="email"
              autoComplete={mode === "login" ? "username" : "email"}
              inputMode="email"
              placeholder="you@company.com"
              aria-invalid={invalid.email || undefined}
              aria-describedby={describedBy}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoFocus={mode === "login"}
            />
          </label>

          <div className="auth-fieldBlock">
            <div className="auth-labelRow">
              <label htmlFor={passwordId}>Password</label>
              {mode === "login" ? (
                <button type="button" className="auth-forgot" onClick={onForgot}>
                  Forgot password?
                </button>
              ) : null}
            </div>
            <span className="auth-field">
              <input
                id={passwordId}
                className={`${inputClass} pr-[4.75rem]`}
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                placeholder={mode === "login" ? "Enter your password" : "At least 10 characters"}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  syncRules(event.target.value);
                }}
                required
                minLength={10}
                aria-invalid={invalid.password || undefined}
                aria-describedby={describedBy}
              />
              <button
                className="auth-ghost"
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => {
                  setShowPassword((value) => !value);
                  onActivity?.(showPassword ? "typing" : "private");
                }}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </span>
          </div>

          {mode === "signup" ? (
            <ul className="auth-rules" aria-label="Password requirements">
              {(
                [
                  ["length", "10+ characters"],
                  ["letter", "A letter"],
                  ["number", "A number"],
                ] as const
              ).map(([key, label]) => (
                <li key={key} className={rules[key] ? "auth-isMet" : undefined} data-met={rules[key]}>
                  <span className="auth-ruleMark" aria-hidden="true">
                    {rules[key] ? "✓" : "·"}
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          ) : null}

          <button className="auth-primary" type="submit" disabled={pending}>
            {pending
              ? mode === "login"
                ? "Signing in…"
                : "Creating…"
              : mode === "login"
                ? "Sign in"
                : "Create workspace"}
          </button>

          <p
            id={noteId}
            className={note?.tone === "error" ? "auth-note auth-noteError" : "auth-note"}
            role={note?.tone === "error" ? "alert" : "status"}
            aria-live="polite"
          >
            {note?.text ?? ""}
          </p>
        </form>

        <div className="auth-footerLinks">
          {mode === "login" ? (
            <p className="auth-switch">
              New to Aegora? <Link href="/signup">Create a workspace</Link>
            </p>
          ) : (
            <p className="auth-switch">
              Already have a workspace? <Link href="/login">Sign in</Link>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
