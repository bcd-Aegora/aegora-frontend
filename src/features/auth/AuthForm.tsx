"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import { enterDemoAction, signInAction, signUpAction } from "@/lib/auth/actions";
import { DEMO_LOGIN } from "@/lib/auth/demo";
import { safeNextPath } from "@/lib/auth/session";
import { validateSignIn, validateSignUp } from "@/lib/auth/validation";
import { FormEvent, useState } from "react";

type AuthFormProps = {
  mode: "login" | "signup";
  onActivity?: (activity: "idle" | "typing" | "private") => void;
};

const inputClass =
  "min-h-12 w-full rounded-[14px] border border-[#17203324] bg-white px-3.5 py-3 font-[inherit] text-ink outline-none focus:border-brand-indigo focus:shadow-[0_0_0_4px_#cab2f633]";

export function AuthForm({ mode, onActivity }: AuthFormProps) {
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [note, setNote] = useState("");
  const [rules, setRules] = useState({ length: false, letter: false, number: false });

  const onPasswordInput = (value: string) => {
    if (mode !== "signup") return;
    setRules({
      length: value.length >= 10,
      letter: /[a-z]/i.test(value),
      number: /\d/.test(value),
    });
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") || "").trim();
    const secret = String(data.get("password") || "");
    const workspace = data.get("workspace");

    const validationError =
      mode === "login"
        ? validateSignIn({ email, password: secret })
        : validateSignUp({
            email,
            password: secret,
            workspace: workspace !== null ? String(workspace) : "",
          });
    if (validationError) {
      setNote(validationError);
      return;
    }

    const next = safeNextPath(searchParams.get("next"));
    const payload = new FormData(event.currentTarget);
    payload.set("next", next);
    const result = mode === "login" ? await signInAction(payload) : await signUpAction(payload);
    if (result?.error) setNote(result.error);
  };

  return (
    <section className="auth-pane flex flex-col rounded-[28px] bg-gradient-to-br from-white to-[#f4f5ff] px-6 py-[26px] pb-[38px] max-md:p-6 md:px-[clamp(24px,5vw,90px)]">
      <Link className="auth-mark mb-12 font-display text-[1.15rem] font-bold tracking-tight max-md:mb-[30px]" href="/">
        <BrandWordmark />
      </Link>
      <div className="auth-sheet my-auto w-full max-w-[420px] max-md:mx-auto motion-safe:animate-[welcomeIn_600ms_var(--ease)_both]">
        <h1 className="mb-2.5">{mode === "login" ? "Welcome back" : "Create a workspace"}</h1>
        <p className="mb-7 max-w-[34ch] text-brand-muted">
          {mode === "login"
            ? "Sign in to the workspace that decides what an agent may pay."
            : "Start a workspace where agents can propose payments and Aegora decides."}
        </p>
        <div className="mb-6 border-l-2 border-brand-lilac pl-[15px] text-[0.85rem] text-brand-muted">
          <span className="mb-1.5 block text-[0.65rem] font-bold tracking-[0.14em] text-brand-indigo">
            AERI / LITTLE GUARDIAN
          </span>
          <p>
            {mode === "login"
              ? "Return to your policies, agent requests, and decision history."
              : "Define your boundaries. Review exceptions. Keep the context behind every decision."}
          </p>
        </div>
        <form className="grid gap-4" onSubmit={onSubmit} noValidate
          onFocusCapture={event => {
            const field = event.target;
            onActivity?.(field instanceof HTMLInputElement && field.name === "password" && showPassword ? "private" : "typing");
          }}
          onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onActivity?.("idle"); }}>
          {mode === "signup" ? (
            <label className="grid gap-2 text-[0.92rem] font-semibold">
              Workspace
              <input
                className={inputClass}
                name="workspace"
                type="text"
                autoComplete="organization"
                placeholder="Northwind finance"
                required
              />
            </label>
          ) : null}
          <label className="grid gap-2 text-[0.92rem] font-semibold">
            Work email
            <input
              className={inputClass}
              name="email"
              type="email"
              autoComplete={mode === "login" ? "username" : "email"}
              placeholder="you@company.com"
              required
            />
          </label>
          <div className="grid gap-2 text-[0.92rem] font-semibold">
            <label htmlFor="password">Password</label>
            <span className="relative">
              <input
                id="password"
                className={`${inputClass} pr-[76px]`}
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                placeholder={mode === "login" ? "Your password" : "At least 10 characters"}
                required
                minLength={10}
                onChange={(event) => onPasswordInput(event.target.value)}
              />
              <button
                className="absolute top-1/2 right-2 min-h-9 -translate-y-1/2 border-0 bg-transparent px-2.5 text-[0.85rem] font-semibold text-brand-muted"
                type="button"
                aria-pressed={showPassword}
                onClick={() => { setShowPassword(value => !value); onActivity?.(showPassword ? "typing" : "private"); }}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </span>
          </div>
          {mode === "login" ? (
            <p className="m-0 flex justify-end text-[0.9rem]">
              <a className="font-semibold underline underline-offset-[3px]" href="#reset">
                Forgot password?
              </a>
            </p>
          ) : (
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {(
                [
                  ["length", "10 characters"],
                  ["letter", "A letter"],
                  ["number", "A number"],
                ] as const
              ).map(([key, label]) => (
                <li
                  key={key}
                  className={
                    rules[key]
                      ? "rounded-full bg-[#e7f4ef] px-2.5 py-1.5 text-[0.85rem] text-[#1d3b30]"
                      : "rounded-full bg-[#1720330f] px-2.5 py-1.5 text-[0.85rem] text-brand-muted"
                  }
                >
                  {label}
                </li>
              ))}
            </ul>
          )}
          <button
            className="auth-primary min-h-12 cursor-pointer rounded-full border-0 bg-gradient-to-br from-brand-indigo to-[#4546a4] font-[inherit] font-semibold text-white shadow-[0_8px_20px_#192b781c] transition hover:-translate-y-0.5 hover:shadow-[0_12px_26px_#192b7833]"
            type="submit"
          >
            {mode === "login" ? "Sign in" : "Create workspace"}
          </button>
          <p className="min-h-[1.2em] text-[0.9rem] text-brand-muted" role="status">
            {note}
          </p>
        </form>
        {mode === "login" ? (
          <>
            <form action={enterDemoAction} className="mt-3">
              <input type="hidden" name="next" value={safeNextPath(searchParams.get("next"))} />
              <button
                type="submit"
                className="min-h-11 w-full cursor-pointer rounded-full border border-brand-indigo/20 bg-white font-[inherit] text-sm font-semibold text-brand-indigo transition hover:bg-brand-ice"
              >
                Continue as demo
              </button>
            </form>
            <p className="mt-3 rounded-lg bg-brand-ice/80 px-3 py-2 text-[0.8rem] text-brand-muted">
              Mock login: <code className="text-brand-indigo">{DEMO_LOGIN.email}</code> /{" "}
              <code className="text-brand-indigo">{DEMO_LOGIN.password}</code>
            </p>
            <p className="mt-[18px] text-[0.9rem] text-brand-muted">
              New to Aegora?{" "}
              <Link className="font-semibold underline underline-offset-[3px]" href="/signup">
                Create a workspace
              </Link>
            </p>
            <p className="mt-[18px] text-[0.9rem] text-brand-muted" id="reset">
              Password reset stays with the workspace owner. This draft does not send mail.
            </p>
          </>
        ) : (
          <p className="mt-[18px] text-[0.9rem] text-brand-muted">
            Already have a workspace?{" "}
            <Link className="font-semibold underline underline-offset-[3px]" href="/login">
              Sign in
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
