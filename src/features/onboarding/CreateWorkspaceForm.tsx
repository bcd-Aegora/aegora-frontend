"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { createWorkspaceAction } from "@/lib/auth/create-workspace-action";
import {
  suggestWorkspaceNameFromEmail,
  validateWorkspaceName,
  WORKSPACE_NAME_MAX_LENGTH,
} from "@/features/dashboard/workspaceNameSuggestion";
import { ArrowRightIcon, SpinnerIcon } from "./setupIcons";

export const TEXT_LINK =
  "cursor-pointer font-semibold text-brand-indigo underline decoration-brand-indigo/30 underline-offset-[3px] transition-colors duration-150 hover:decoration-brand-indigo focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--brand-indigo)_35%,transparent)] disabled:cursor-not-allowed disabled:opacity-50";

type Props = {
  /** Signed-in email, used to suggest a name. */
  email: string;
  /** Controlled so the page can mirror the name in its preview and topbar. */
  name: string;
  onNameChange: (name: string) => void;
  autoFocus?: boolean;
  /** Lets the page disable its other actions while the workspace is being created. */
  onPendingChange?: (pending: boolean) => void;
  /** The server refused because the caller already owns the most workspaces allowed. */
  onLimitReached?: (message: string) => void;
};

/**
 * Workspace name + Create. Shared by the first-workspace screen and /workspaces/new so the two
 * never drift. On success the action redirects to setup step 2 (/welcome); only failures return.
 */
export function CreateWorkspaceForm({ email, name, onNameChange, autoFocus, onPendingChange, onLimitReached }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const suggestedName = suggestWorkspaceNameFromEmail(email);
  const remaining = WORKSPACE_NAME_MAX_LENGTH - name.length;

  useEffect(() => {
    onPendingChange?.(pending);
  }, [pending, onPendingChange]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setServerError(null);

    const check = validateWorkspaceName(name);
    if (!check.ok) {
      setFieldError(check.message);
      inputRef.current?.focus();
      return;
    }

    setFieldError(null);
    const formData = new FormData();
    formData.set("name", check.value);

    startTransition(async () => {
      const result = await createWorkspaceAction(formData);
      if (result.ok) return;
      if (result.limitReached && onLimitReached) {
        onLimitReached(result.message);
        return;
      }
      setServerError(result.message);
      inputRef.current?.focus();
    });
  }

  function handleApplySuggestion() {
    if (!suggestedName || pending) return;
    onNameChange(suggestedName);
    setFieldError(null);
    setServerError(null);
    inputRef.current?.focus();
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <Field
        ref={inputRef}
        appearance="outlined"
        label="Workspace name"
        name="name"
        type="text"
        autoComplete="organization"
        autoFocus={autoFocus}
        maxLength={WORKSPACE_NAME_MAX_LENGTH}
        placeholder={suggestedName ? `e.g. ${suggestedName}` : "e.g. Northwind Finance"}
        hint={remaining <= 15 ? `${Math.max(0, remaining)} characters left` : undefined}
        error={fieldError}
        value={name}
        onChange={(event) => {
          onNameChange(event.target.value);
          if (fieldError) setFieldError(null);
          if (serverError) setServerError(null);
        }}
        required
        readOnly={pending}
      />

      <p className="mt-2.5 text-sm text-brand-muted">
        Usually your company or team name. Your teammates will see it.
        {suggestedName && !name.trim() ? (
          <>
            {" "}
            <button type="button" disabled={pending} onClick={handleApplySuggestion} className={TEXT_LINK}>
              Use {suggestedName}
            </button>
          </>
        ) : null}
      </p>

      {serverError ? (
        <Notice tone="danger" className="mt-4 !bg-bad-soft !shadow-none">
          {serverError}
        </Notice>
      ) : null}

      <Button
        type="submit"
        disabled={pending}
        aria-busy={pending || undefined}
        className="group mt-6 min-h-12 w-full gap-2 sm:w-auto sm:min-w-[13rem]"
      >
        {pending ? (
          <>
            <SpinnerIcon />
            Creating workspace…
          </>
        ) : (
          <>
            Create workspace
            <ArrowRightIcon />
          </>
        )}
      </Button>
    </form>
  );
}
