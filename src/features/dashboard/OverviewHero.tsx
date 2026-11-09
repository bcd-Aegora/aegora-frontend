"use client";

import { useRef, type PointerEvent } from "react";
import Link from "next/link";
import { AeriMascot, type AeriMotion } from "@/components/aeri/AeriMascot";
import { RingGauge } from "@/components/ui";
import type { Decision } from "@/lib/domain/decision";
import { DecisionSplit } from "./DecisionSplit";

type Props = {
  pendingCount: number;
  decisionCounts: Record<Decision, number>;
  spent: number;
  dailyBudget: number;
  asset: string;
  budgetLabel: string;
};

/**
 * Top of the console. AERI's face mirrors the real state: calm (REVIEW) while people are needed,
 * happy (ALLOW) when the queue is clear. The page text says the same thing, so the mascot is
 * decoration plus reinforcement, never the only signal.
 */
export function OverviewHero({ pendingCount, decisionCounts, spent, dailyBudget, asset, budgetLabel }: Props) {
  const waiting = pendingCount > 0;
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
      className="console-overview-hero relative p-5 sm:p-8"
    >
      <div className="relative grid items-center gap-6 2xl:grid-cols-[minmax(0,1fr)_21rem] 2xl:gap-10">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
          <div className="h-20 w-20 shrink-0 sm:h-28 sm:w-28" aria-hidden="true">
            <AeriMascot mood={waiting ? "calm" : "happy"} renderMode="layered" motion={gaze} />
          </div>
          <div className="min-w-0">
            <h1 id="overview-title" className="text-[1.65rem] leading-tight sm:text-4xl">
              {waiting
                ? `${pendingCount} payment${pendingCount === 1 ? "" : "s"} need${pendingCount === 1 ? "s" : ""} your decision`
                : "All clear. Every request has a decision."}
            </h1>
            <p className="mt-2 max-w-md text-sm text-brand-muted sm:text-base">
              {waiting
                ? "Nothing settles until someone reviews. You see the amount, provider and policy for each."
                : "No demo payment is waiting on you. Explore a request, its policy decision and its evidence."}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/preflight"
                className="ui-button ui-button--primary inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-semibold text-white"
              >
                Start guided demo →
              </Link>
              <Link
                href="/approvals"
                className="ui-button ui-button--secondary glass inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold text-brand-indigo transition duration-150 hover:brightness-105 active:scale-[0.98]"
              >
                {waiting ? `Review ${pendingCount} waiting` : "Open approvals"}
              </Link>
            </div>
            <Link href="/transactions" className="mt-3 inline-flex min-h-9 items-center text-sm font-semibold text-brand-indigo underline underline-offset-4">See all requests</Link>
          </div>
        </div>

        <div className="console-overview-summary space-y-5">
          <div>
            <h2 className="mb-3 font-display text-base font-semibold tracking-tight">Decisions today</h2>
            <DecisionSplit counts={decisionCounts} />
          </div>
          <div className="flex items-center gap-4 border-t border-white/70 pt-4">
            <RingGauge
              label="Daily budget used"
              used={spent}
              limit={dailyBudget}
              valueText={`${spent.toFixed(2)} of ${dailyBudget.toFixed(2)} ${asset}`}
              size={116}
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-wide text-brand-muted uppercase">Daily budget</p>
              <p className="mt-0.5 font-display text-xl font-bold tracking-tight tabular-nums">
                {spent.toFixed(2)}
                <span className="text-sm font-semibold text-brand-muted"> / {dailyBudget.toFixed(2)} {asset}</span>
              </p>
              <p className="mt-1.5 text-xs text-brand-muted">{budgetLabel}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
