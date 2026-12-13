"use client";

import { type FormEvent, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { NameAgentArt } from "./AgentArt";
import { MAX_NAME_LENGTH, availableSuggestions, validateAgentName } from "./agentName";

/** Default wallet metadata for a new bounded test agent (public metadata only — no keys). */
export const NEW_AGENT_WALLET = "Test wallet · bounded";
export const NEW_AGENT_NETWORK = "Base Sepolia";
/** Demo metadata for the bounded Base Sepolia test wallet — not a live custody vendor. */
export const NEW_AGENT_WALLET_PROVIDER = "aegora-test-wallet";
export const NEW_AGENT_WALLET_CUSTODY = "TEST_BOUNDED" as const;

type Props = {
  name: string;
  onNameChange: (name: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  /** Omit when the panel cannot be dismissed (an empty fleet has nothing else to do). */
  onCancel?: () => void;
  /** A create request is in flight. */
  creating: boolean;
  /** Anything else that should hold the button, such as the list still loading. */
  disabled?: boolean;
  /** Names already in the loaded list, for the live duplicate hint. */
  existingNames: readonly string[];
  /** A name problem found at submit time. */
  fieldError?: string | null;
  /** The create request failed. Shown here so the name stays put and the reason is next to it. */
  submitError?: string | null;
  autoFocus?: boolean;
  /** `card` is the inline glass panel; `plain` sits inside a Modal. */
  surface?: "card" | "plain";
};

/** Step one of the agent flow: a single field, with what it will be created with stated beside it. */
export function NewAgentPanel({
  name,
  onNameChange,
  onSubmit,
  onCancel,
  creating,
  disabled = false,
  existingNames,
  fieldError = null,
  submitError = null,
  autoFocus = false,
  surface = "card",
}: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const check = validateAgentName(name, existingNames);
  const suggestions = name.trim() === "" ? availableSuggestions(existingNames) : [];

  // "Too short" is guidance while typing, not an error. Only real problems turn the field red.
  const liveError = check.kind === "duplicate" || check.kind === "long" ? check.message : null;
  const error = liveError ?? fieldError;
  const hint =
    check.kind === "short" ? check.message : "Name it for the job it does, so the audit trail reads clearly later.";
  const framed = surface === "card";

  return (
    <form
      ref={formRef}
      id="new-agent-form"
      onSubmit={onSubmit}
      onKeyDown={(event) => {
        if (event.key === "Escape" && onCancel) {
          event.stopPropagation();
          onCancel();
        }
      }}
      noValidate
      aria-label="Register a new agent"
      className={
        framed
          ? "glass grid gap-5 rounded-[1.35rem] p-5 motion-safe:animate-[pop_200ms_var(--ease)_both] sm:p-6 md:grid-cols-[auto_minmax(0,1fr)] md:items-start md:gap-8"
          : "grid gap-5 p-5 sm:p-6"
      }
    >
      {framed ? <NameAgentArt className="hidden w-36 md:block" /> : null}

      <div className="flex min-w-0 max-w-xl flex-col gap-4">
        <h2 className="font-display text-xl font-semibold tracking-tight">New agent</h2>

        <div>
          <Field
            label="Agent name"
            name="name"
            value={name}
            onChange={(event) => onNameChange(event.target.value)}
            placeholder="ResearchBot"
            autoComplete="off"
            autoFocus={autoFocus}
            maxLength={MAX_NAME_LENGTH}
            hint={hint}
            error={error}
          />
          {name.trim() !== "" ? (
            <p aria-hidden="true" className="mt-1 text-right text-xs text-brand-muted tabular-nums">
              {name.trim().length}/{MAX_NAME_LENGTH}
            </p>
          ) : null}
        </div>

        {suggestions.length > 0 ? (
          <div role="group" aria-label="Name suggestions" className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-brand-muted">Try an example:</span>
            {suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => {
                  onNameChange(suggestion);
                  formRef.current?.querySelector("input")?.focus();
                }}
                className="min-h-11 rounded-full bg-brand-ice px-3.5 text-sm text-brand-indigo transition hover:brightness-95 md:min-h-9"
              >
                {suggestion}
              </button>
            ))}
          </div>
        ) : null}

        <p className="text-sm leading-relaxed text-brand-muted">
          It starts <strong className="font-semibold text-ink">active</strong> on{" "}
          <strong className="font-semibold text-ink">{NEW_AGENT_NETWORK}</strong> with a bounded test wallet. Next
          you set its spending rules.
        </p>

        {submitError ? (
          <p role="alert" className="rounded-xl bg-bad-soft px-3.5 py-3 text-sm text-bad-ink">
            {submitError}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button type="submit" className="flex-1 sm:flex-none" disabled={!check.valid || creating || disabled}>
            {creating ? "Creating…" : "Create agent"}
          </Button>
          {onCancel ? (
            <Button variant="ghost" className="flex-1 sm:flex-none" onClick={onCancel}>
              Cancel
            </Button>
          ) : null}
        </div>
      </div>
    </form>
  );
}
