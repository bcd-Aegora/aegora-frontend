import { ArrowRight, Bot, Check, CircleHelp, Compass, PartyPopper, Send, ShieldCheck, UserPlus } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "@/components/ui/HardLink";
import { IconTile } from "@/features/onboarding/setupVisuals";
import { openConsoleTour } from "./ConsoleTour";
import { firstRunProgress, type FirstRunStep } from "./firstRunSteps";

const WORD = { done: "Done", todo: "To do", unknown: "Could not check" } as const;

/** Action wording per step, so the next click says what it does. */
const ACTION: Record<FirstRunStep["id"], { cta: string; why: string; icon: LucideIcon }> = {
  agent: {
    icon: Bot,
    cta: "Create your first agent",
    why: "An agent is the software that asks to pay. Start with one.",
  },
  policy: {
    icon: ShieldCheck,
    cta: "Set a spending rule",
    why: "Without a rule, the agent has no limit. Policy decides every request.",
  },
  request: {
    icon: Send,
    cta: "Send a test request",
    why: "Use Developers to send one request and watch it reach Payments.",
  },
};

/**
 * Onboarding for a workspace with no agents yet. Three real steps, one "next up" action,
 * and a guide. Inviting people is optional and does not gate completion.
 */
export function FirstRunChecklist({
  steps,
  canLink,
  canInvite = false,
}: {
  steps: readonly FirstRunStep[];
  canLink: (href: string) => boolean;
  /** Owner-only invite hint. Does not change whether the checklist is complete. */
  canInvite?: boolean;
}) {
  const progress = firstRunProgress(steps);
  const percent = Math.round((progress.done / progress.total) * 100);
  const nextStep = steps.find((step) => step.id === progress.nextId) ?? null;

  return (
    <section aria-labelledby="first-run-title" className="glass rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-muted">Onboarding</p>
        <p className="text-sm font-semibold tabular-nums text-brand-indigo">
          {progress.done} of {progress.total} done
        </p>
      </div>

      <h2 id="first-run-title" className="mt-2 font-display text-2xl font-semibold tracking-tight text-brand-indigo">
        Get your first payment decided
      </h2>
      <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-brand-muted">
        Three steps. Policy still decides whether any request can settle.
      </p>

      <div
        role="progressbar"
        aria-label="Onboarding progress"
        aria-valuemin={0}
        aria-valuemax={progress.total}
        aria-valuenow={progress.done}
        className="mt-4 h-1.5 overflow-hidden rounded-full bg-ink/10"
      >
        <div
          className="h-full rounded-full bg-[linear-gradient(90deg,var(--brand-indigo),var(--brand-cyan))] transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${percent}%` }}
        />
      </div>

      {nextStep ? (
        <div className="mt-5 flex flex-col gap-4 rounded-xl border border-brand-indigo/15 bg-surface p-4 sm:flex-row sm:items-center">
          <IconTile icon={ACTION[nextStep.id].icon} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-muted">Next up</p>
            <p className="mt-1 font-semibold text-brand-indigo">{ACTION[nextStep.id].cta}</p>
            <p className="mt-1 text-sm leading-relaxed text-brand-muted">{ACTION[nextStep.id].why}</p>
          </div>
          {canLink(nextStep.href) ? (
            <Link
              href={nextStep.href}
              className="group inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-fill px-4 text-sm font-semibold text-brand-on-fill transition-colors duration-150 hover:bg-brand-fill-hover"
            >
              {ACTION[nextStep.id].cta}
              <ArrowRight
                size={16}
                strokeWidth={2}
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
              />
            </Link>
          ) : (
            <p className="text-sm font-medium text-brand-muted sm:max-w-[16rem]">
              Your role cannot open this step. Ask an owner or admin to continue.
            </p>
          )}
        </div>
      ) : (
        <div className="mt-5 flex items-center gap-3 rounded-xl bg-ok-soft px-4 py-3 text-sm font-semibold text-ok-ink">
          <PartyPopper size={20} strokeWidth={1.9} aria-hidden="true" className="shrink-0" />
          All three steps are done. This checklist will leave Overview.
        </div>
      )}

      <ol className="mt-5 grid gap-1.5">
        {steps.map((step) => {
          const isNext = step.id === progress.nextId;
          const StepIcon = step.state === "done" ? Check : step.state === "unknown" ? CircleHelp : ACTION[step.id].icon;
          return (
            <li
              key={step.id}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${isNext ? "bg-ink/[0.03]" : ""}`}
            >
              <span
                aria-hidden="true"
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${
                  step.state === "done"
                    ? "bg-ok-soft text-ok-ink"
                    : step.state === "unknown"
                      ? "bg-warn-soft text-warn-ink"
                      : isNext
                        ? "bg-brand-lilac-soft text-brand-indigo"
                        : "bg-ink/[0.04] text-brand-muted"
                }`}
              >
                <StepIcon size={15} strokeWidth={2} />
              </span>
              <span className={`min-w-0 flex-1 ${step.state === "done" ? "text-brand-muted line-through decoration-ink/25" : "font-medium text-ink"}`}>
                {step.label}
              </span>
              <span className={`text-xs font-medium ${step.state === "unknown" ? "text-warn-ink" : "text-brand-muted"}`}>
                {WORD[step.state]}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-ink/10 pt-4 text-sm text-brand-muted">
        <button
          type="button"
          className="inline-flex items-center gap-1.5 font-semibold text-brand-indigo underline-offset-2 hover:underline"
          onClick={() => openConsoleTour()}
        >
          <Compass size={15} strokeWidth={2} aria-hidden="true" />
          Show the guide
        </button>
        {canInvite ? (
          <span>
            <UserPlus size={15} strokeWidth={2} aria-hidden="true" className="mr-1.5 inline-block align-[-3px] text-brand-indigo" />
            Add teammates under{" "}
            <Link href="/settings" className="font-semibold text-brand-indigo underline-offset-2 hover:underline">
              Settings → Members
            </Link>
            . They join once they sign in with the same email.
          </span>
        ) : null}
      </div>
    </section>
  );
}
