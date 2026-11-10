import type { SignInInput, SignUpInput } from "./types";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function passwordOk(secret: string): boolean {
  return secret.length >= 10 && /[a-z]/i.test(secret) && /\d/.test(secret);
}

export function validateSignIn(input: SignInInput): string | null {
  const email = input.email.trim();
  if (!EMAIL.test(email)) return "Use a work email.";
  if (!passwordOk(input.password)) {
    return "Password needs 10 characters, a letter, and a number.";
  }
  return null;
}

export function validateSignUp(input: SignUpInput): string | null {
  const base = validateSignIn(input);
  if (base) return base;
  if (input.workspace.trim().length < 2) return "Name the workspace.";
  return null;
}
