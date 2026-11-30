import type { SignInInput, SignUpInput } from "./types";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type AuthField = "workspace" | "email" | "password";

/** One message per failing field, so the form can show each next to its input. */
export type FieldErrors = Partial<Record<AuthField, string>>;

/** The order the fields appear on screen: decides which error comes first and where focus goes. */
export const AUTH_FIELD_ORDER: readonly AuthField[] = ["workspace", "email", "password"];

/** Rules for choosing a new password. The sign-up checklist and validation both read this. */
export function passwordRules(secret: string) {
  return [
    { key: "length", label: "10+ characters", need: "10 or more characters", met: secret.length >= 10 },
    { key: "letter", label: "A letter", need: "a letter", met: /[a-z]/i.test(secret) },
    { key: "number", label: "A number", need: "a number", met: /\d/.test(secret) },
  ] as const;
}

function emailError(raw: string): string | null {
  const email = raw.trim();
  if (!email) return "Enter your work email.";
  if (!EMAIL.test(email)) return "Enter an email like you@company.com.";
  return null;
}

function newPasswordError(secret: string): string | null {
  if (!secret) return "Choose a password.";
  const missing: string[] = passwordRules(secret)
    .filter((rule) => !rule.met)
    .map((rule) => rule.need);
  if (missing.length === 0) return null;
  const last = missing.pop();
  const list = missing.length ? `${missing.join(", ")} and ${last}` : last;
  return `Your password still needs ${list}.`;
}

/** Sign-in only checks that something was typed. Rules for new passwords must not lock out existing ones. */
export function signInErrors(input: SignInInput): FieldErrors {
  const errors: FieldErrors = {};
  const email = emailError(input.email);
  if (email) errors.email = email;
  if (!input.password) errors.password = "Enter your password.";
  return errors;
}

export function signUpErrors(input: SignUpInput): FieldErrors {
  const errors: FieldErrors = {};
  if (input.workspace.trim().length < 2) {
    errors.workspace = "Name your workspace with at least 2 characters.";
  }
  const email = emailError(input.email);
  if (email) errors.email = email;
  const password = newPasswordError(input.password);
  if (password) errors.password = password;
  return errors;
}

function firstError(errors: FieldErrors): string | null {
  const field = AUTH_FIELD_ORDER.find((name) => errors[name]);
  return field ? errors[field]! : null;
}

export function validateSignIn(input: SignInInput): string | null {
  return firstError(signInErrors(input));
}

export function validateSignUp(input: SignUpInput): string | null {
  return firstError(signUpErrors(input));
}
