import type { ReactNode } from "react";
import { Card } from "./Card";
import { Notice } from "./Notice";
import { toStateTone, type StateKind } from "./statePanelModel";

type LegacyKind = "denied" | "error";

const META: Record<LegacyKind, { tone: "attention" | "danger"; ring: string; role: "status" | "alert" }> = {
  denied: { tone: "attention", ring: "bg-warn-soft text-warn-ink", role: "status" },
  error: { tone: "danger", ring: "bg-bad-soft text-bad-ink", role: "alert" },
};

/** Lock for "not allowed", a broken link for "a dependency is down". Drawn, one stroke weight. */
function Icon({ kind }: { kind: LegacyKind }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {kind === "denied" ? (
        <>
          <rect x="5" y="11" width="14" height="9" rx="2.5" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          <path d="M12 15v2" />
        </>
      ) : (
        <>
          <path d="M9.5 14.5 7 17a3.5 3.5 0 0 1-5-5l3-3" />
          <path d="m14.5 9.5 2.5-2.5a3.5 3.5 0 0 1 5 5l-3 3" />
          <path d="m8 8-1.5-1.5M16 16l1.5 1.5M5 19l2-2M19 5l-2 2" />
        </>
      )}
    </svg>
  );
}

type LegacyStatePanelProps = {
  kind: LegacyKind;
  title: string;
  children: ReactNode;
  /** A reference the user can quote to support. */
  detail?: string;
  actions?: ReactNode;
};

type JourneyStatePanelProps = {
  kind: StateKind;
  title: string;
  description: string;
  action?: ReactNode;
};

export type StatePanelProps = LegacyStatePanelProps | JourneyStatePanelProps;

function isLegacyProps(props: StatePanelProps): props is LegacyStatePanelProps {
  return props.kind === "denied" || props.kind === "error";
}

function LegacyStatePanel({ kind, title, children, detail, actions }: LegacyStatePanelProps) {
  const meta = META[kind];
  return (
    <section role={meta.role} aria-labelledby="state-title" className="mx-auto max-w-xl py-6 sm:py-12">
      <Card tone={meta.tone} className="space-y-4 !p-6 text-center sm:!p-8">
        <div className={`mx-auto grid h-14 w-14 place-items-center rounded-2xl ${meta.ring}`}>
          <Icon kind={kind} />
        </div>
        <h1 id="state-title" className="text-2xl sm:text-3xl">
          {title}
        </h1>
        <div className="mx-auto max-w-md text-sm text-brand-muted sm:text-base">{children}</div>
        {detail ? <p className="text-xs text-brand-muted tabular-nums">{detail}</p> : null}
        {actions ? <div className="flex flex-wrap justify-center gap-2 pt-1">{actions}</div> : null}
      </Card>
    </section>
  );
}

/**
 * Inline journey states use `Notice` tones; full-page gate states (`denied` / `error`) keep the centered card layout.
 */
export function StatePanel(props: StatePanelProps) {
  if (isLegacyProps(props)) {
    return <LegacyStatePanel {...props} />;
  }

  const { kind, title, description, action } = props;
  return (
    <Notice tone={toStateTone(kind)}>
      <p className="font-semibold">{title}</p>
      <p>{description}</p>
      {action ?? null}
    </Notice>
  );
}