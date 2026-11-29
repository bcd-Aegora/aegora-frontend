"use client";

import { type FormEvent, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { Facts } from "@/components/ui/Facts";
import { Field } from "@/components/ui/Field";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { AgentSeal } from "./AgentSeal";
import { MAX_NAME_LENGTH, availableSuggestions, validateAgentName } from "./agentName";
import { STATUS_LABEL, STATUS_TONE } from "./statusStyles";

/** Default wallet metadata for a new bounded test agent (public metadata only — no keys). */
export const NEW_AGENT_WALLET = "Test wallet · bounded";
export const NEW_AGENT_NETWORK = "Base Sepolia";
export const NEW_AGENT_WALLET_PROVIDER = "hardhat";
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
};

/** Live preview of the card that will be created. Decorative: the hint text states the same facts. */
function Preview({ name }: { name: string }) {
  const trimmed = name.trim();
  return (
    <div aria-hidden="true" className="space-y-3">
      <p className="text-[0.7rem] font-semibold tracking-[0.14em] text-brand-muted uppercase">Preview</p>
      <div
        data-status="ACTIVE"
        className="agent-card flex flex-col gap-4 overflow-hidden rounded-[1.25rem] p-4"
      >
        <div className="flex items-start gap-3">
          <AgentSeal name={trimmed} status="ACTIVE" size="lg" />
          <div className="min-w-0 flex-1">
            <p
              className={`font-display text-xl leading-tight font-semibold tracking-tight break-words ${
                trimmed ? "text-ink" : "text-brand-muted/70"
              }`}
            >
              {trimmed || "Agent name"}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
              <StatusBadge tone={STATUS_TONE.ACTIVE}>{STATUS_LABEL.ACTIVE}</StatusBadge>
              <span className="font-mono text-xs text-brand-muted">ID on create</span>
            </div>
          </div>
        </div>
        <div className="border-t border-ink/5 pt-3">
          <Facts
            items={[
              { label: "Wallet", value: NEW_AGENT_WALLET },
              { label: "Custody", value: "Bounded test" },
              { label: "Provider", value: NEW_AGENT_WALLET_PROVIDER },
              { label: "Network", value: NEW_AGENT_NETWORK },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

/** The create-agent form with a live preview, instant name feedback and starter names. */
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
}: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const check = validateAgentName(name, existingNames);
  const suggestions = name.trim() === "" ? availableSuggestions(existingNames) : [];

  // "Too short" is guidance while typing, not an error. Only real problems turn the field red.
  const liveError = check.kind === "duplicate" || check.kind === "long" ? check.message : null;
  const error = liveError ?? fieldError;
  const hint =
    check.kind === "short"
      ? check.message
      : "Starts Active on Base Sepolia with bounded test-wallet metadata (label, custody, provider). Address can be set later. Policy still checks every payment it proposes.";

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
      className="glass grid gap-6 rounded-[1.5rem] p-4 motion-safe:animate-[pop_200ms_var(--ease)_both] sm:p-5 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] lg:gap-8"
    >
      <Preview name={name} />

      <div className="flex min-w-0 flex-col gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight">New agent</h2>
          <p className="mt-1 text-sm text-brand-muted">
            Name it for the job it does, so the audit trail reads clearly later.
          </p>
        </div>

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
            <span className="text-xs text-brand-muted">Try</span>
            {suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => {
                  onNameChange(suggestion);
                  formRef.current?.querySelector("input")?.focus();
                }}
                className="glass min-h-11 rounded-full border border-transparent px-3.5 text-sm text-brand-indigo transition hover:brightness-[1.02] md:min-h-9"
              >
                {suggestion}
              </button>
            ))}
          </div>
        ) : null}

        {submitError ? (
          <p role="alert" className="rounded-xl border border-transparent bg-bad-soft px-3.5 py-3 text-sm text-bad-ink">
            {submitError}
          </p>
        ) : null}

        <div className="mt-auto flex flex-wrap gap-2">
          <Button
            type="submit"
            className="flex-1 sm:flex-none"
            disabled={!check.valid || creating || disabled}
          >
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
