"use client";

import { useRef, type PointerEvent } from "react";
import Link from "next/link";
import { AeriMascot, type AeriMotion } from "@/components/aeri/AeriMascot";
import { Meter } from "@/components/ui";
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
      className="rise relative overflow-hidden rounded-xl border border-white/80 bg-[linear-gradient(135deg,#f9fbff_0%,#ede8ff_58%,#dcf1ff_100%)] p-5 shadow-[0_1px_2px_#192b780a,0_20px_50px_#4a5bbd1f] sm:p-7"
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-24 -right-16 h-72 w-72 rounded-full ${
          waiting
            ? "bg-[radial-gradient(circle,#cab2f680,transparent_70%)]"
            : "bg-[radial-gradient(circle,#a4e8f699,transparent_70%)]"
        }`}
      />
      <div className="relative grid items-center gap-6 xl:grid-cols-[minmax(0,1fr)_21rem] xl:gap-10">
        <div className="flex items-center gap-4 sm:gap-6">
          <div className="h-24 w-24 shrink-0 sm:h-36 sm:w-36" aria-hidden="true">
            <AeriMascot mood={waiting ? "calm" : "happy"} renderMode="layered" motion={gaze} />
          </div>
          <div className="min-w-0">
            <p className="text-sm text-brand-muted">Agents propose payments. Aegora decides.</p>
            <h1 id="overview-title" className="mt-1.5 text-[1.65rem] leading-tight sm:text-4xl">
              {waiting
                ? `${pendingCount} payment${pendingCount === 1 ? "" : "s"} need${pendingCount === 1 ? "s" : ""} your decision`
                : "All clear. Every request has a decision."}
            </h1>
            <p className="mt-2 max-w-md text-sm text-brand-muted sm:text-base">
              {waiting
                ? "Nothing settles until someone reviews. You see the amount, provider and policy for each."
                : "No payment is waiting on you. Limits are enforced by the backend, not this screen."}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/approvals"
                className="inline-flex min-h-11 items-center rounded-lg bg-brand-indigo px-4 text-sm font-semibold text-white transition duration-150 hover:bg-brand-indigo-hover active:scale-[0.98]"
              >
                {waiting ? `Review ${pendingCount} waiting` : "Open approvals"}
              </Link>
              <Link
                href="/transactions"
                className="inline-flex min-h-11 items-center rounded-lg border border-brand-indigo/20 bg-white/80 px-4 text-sm font-semibold text-brand-indigo transition duration-150 hover:bg-white active:scale-[0.98]"
              >
                See all requests
              </Link>
            </div>
          </div>
        </div>

        <div className="space-y-5 rounded-xl border border-white/80 bg-white/75 p-4 sm:p-5">
          <div>
            <h2 className="mb-3 font-display text-base font-semibold tracking-tight">Decisions today</h2>
            <DecisionSplit counts={decisionCounts} />
          </div>
          <div className="border-t border-brand-indigo/10 pt-4">
            <Meter
              label="Daily budget used"
              used={spent}
              limit={dailyBudget}
              valueText={`${spent.toFixed(2)} of ${dailyBudget.toFixed(2)} ${asset}`}
            />
            <p className="mt-2 text-xs text-brand-muted">{budgetLabel}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
