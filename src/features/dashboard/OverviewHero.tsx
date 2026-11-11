"use client";

import { useRef, type PointerEvent } from "react";
import Link from "next/link";
import { AeriMascot, type AeriMotion } from "@/components/aeri/AeriMascot";
import { AERI_LABELS } from "@/components/aeri/types";
import { RingGauge } from "@/components/ui";
import type { Decision } from "@/lib/domain/decision";
import { DecisionSplit } from "./DecisionSplit";
import { overviewAeriMood } from "./overviewAeriMood";

type Props = {
  pendingCount: number;
  /** Paused agents or degraded providers. Anything above 0 means "all clear" would be untrue. */
  otherAttentionCount: number;
  decisionCounts: Record<Decision, number>;
  spent: number;
  dailyBudget: number;
  asset: string;
  budgetLabel: string;
};

/**
 * Top of the console. AERI mirrors workspace status (calm / shut / happy / idle) alongside the
 * headline — decoration plus reinforcement, never the only signal.
 */
export function OverviewHero({ pendingCount, otherAttentionCount, decisionCounts, spent, dailyBudget, asset, budgetLabel }: Props) {
  const waiting = pendingCount > 0;
  const clear = !waiting && otherAttentionCount === 0;
  const mood = overviewAeriMood({ pendingCount, otherAttentionCount, decisionCounts });
  // AERI turns toward the pointer. The ref is read by the mascot's own frame loop, so moving
  // the mouse never re-renders React. Reduced motion disables the loop inside AeriMascot.
  const gaze = useRef<AeriMotion>({ x: 0, y: 0, progress: 0 });
  const look = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    gaze.current = {
      x: ((event.clientX - box.left) / box.width - 0.35) * 2,
      y: ((event.clientY - box.top) / box.height - 0.5) * 2,
      progress: 0,
    };
  };
  const rest = () => {
    gaze.current = { x: 0, y: 0, progress: 0 };
  };
  return (
    <section
      aria-labelledby="overview-title"
      onPointerMove={look}
      onPointerLeave={rest}
      className="console-overview-hero relative p-5 sm:p-8 lg:p-9"
    >
      <div className="relative z-[1] grid items-center gap-8 xl:grid-cols-[minmax(0,1.15fr)_minmax(17rem,0.85fr)] xl:gap-10">
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-6">
          <div
            className="h-32 w-32 shrink-0 sm:h-40 sm:w-40 lg:h-48 lg:w-48"
            role="img"
            aria-label={AERI_LABELS[mood]}
          >
            <AeriMascot mood={mood} renderMode="auto" motion={gaze} />
          </div>
          <div className="min-w-0">
            <p className="mb-2 text-[0.68rem] font-bold tracking-[0.14em] text-brand-indigo/70 uppercase">
              Workspace overview
            </p>
            <h1 id="overview-title" className="font-display text-[1.75rem] leading-[1.08] tracking-tight sm:text-[2.35rem]">
              {waiting
                ? `${pendingCount} payment${pendingCount === 1 ? "" : "s"} need${pendingCount === 1 ? "s" : ""} your decision`
                : clear
                  ? "All clear. Every request has a decision."
                  : "No payment needs a decision, but something needs attention"}
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-brand-muted sm:text-[1.02rem]">
              {waiting
                ? "Nothing settles until someone reviews. You see the amount, provider and policy for each."
                : clear
                  ? "No demo payment is waiting on you. Explore a request, its policy decision and its evidence."
                  : "A paused agent or a degraded provider can stop payments. See Needs attention below."}
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                href="/preflight"
                className="ui-button ui-button--primary inline-flex min-h-11 items-center rounded-xl px-5 text-sm font-semibold text-white"
              >
                Try the policy simulator →
              </Link>
              <Link
                href="/approvals"
                className="ui-button ui-button--secondary glass inline-flex min-h-11 items-center rounded-xl px-5 text-sm font-semibold text-brand-indigo"
              >
                {waiting ? `Review ${pendingCount} waiting` : "Open approvals"}
              </Link>
            </div>
            <Link
              href="/transactions"
              className="mt-3.5 inline-flex min-h-9 items-center text-sm font-semibold text-brand-indigo underline underline-offset-4"
            >
              See all payments
            </Link>
          </div>
        </div>

        <div className="console-overview-summary space-y-5 rounded-2xl bg-white/45 p-4 ring-1 ring-inset ring-white/70 sm:p-5">
          <div>
            <h2 className="mb-3 font-display text-base font-semibold tracking-tight">Decisions today</h2>
            <DecisionSplit counts={decisionCounts} />
          </div>
          <div className="flex items-center gap-4 border-t border-[#dfe4f4] pt-5">
            <RingGauge
              label="Daily budget used"
              used={spent}
              limit={dailyBudget}
              valueText={`${spent.toFixed(2)} of ${dailyBudget.toFixed(2)} ${asset}`}
              size={112}
            />
            <div className="min-w-0">
              <p className="text-[0.68rem] font-semibold tracking-[0.05em] text-brand-muted uppercase">
                Daily budget
              </p>
              <p className="mt-1 font-display text-xl font-bold tracking-tight tabular-nums">
                {spent.toFixed(2)}
                <span className="text-sm font-semibold text-brand-muted">
                  {" "}
                  / {dailyBudget.toFixed(2)} {asset}
                </span>
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-brand-muted">{budgetLabel}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
