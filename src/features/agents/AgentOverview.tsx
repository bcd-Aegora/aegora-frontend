import type { Summary } from "./agentSummary";

type Props = {
  summary: Summary;
  /** True while only agents without rules are listed. */
  showingMissing: boolean;
  onShowMissing: () => void;
};

/** One line in the filter bar saying what needs attention. The words come from `summaryFor`. */
export function AgentOverview({ summary, showingMissing, onShowMissing }: Props) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 rounded-xl bg-warn-soft px-3 py-1.5 text-sm text-warn-ink">
      <p className="min-w-0">
        <strong className="font-semibold">{summary.headline}</strong> {summary.detail}
      </p>
      {summary.missing > 0 && !showingMissing ? (
        <button
          type="button"
          onClick={onShowMissing}
          className="min-h-11 font-semibold text-brand-indigo underline underline-offset-4 md:min-h-7"
        >
          Show {summary.missing === 1 ? "that agent" : `those ${summary.missing}`}
        </button>
      ) : null}
    </div>
  );
}
