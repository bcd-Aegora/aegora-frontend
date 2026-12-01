import type { LucideIcon } from "lucide-react";
import {
  ChevronRight,
  ClipboardList,
  LayoutGrid,
  List,
  Pause,
  Play,
  Plus,
  Snowflake,
  Wallet,
} from "lucide-react";

export const AgentIcons = {
  rules: Wallet,
  pause: Pause,
  resume: Play,
  freeze: Snowflake,
  review: ClipboardList,
  open: ChevronRight,
  add: Plus,
  cards: LayoutGrid,
  list: List,
  chevron: ChevronRight,
} as const;

type Props = {
  icon: LucideIcon;
  label: string;
  className?: string;
};

/** Icon + short label for Agents fleet actions. Icon is decorative. */
export function AgentAction({ icon: Icon, label, className = "" }: Props) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`.trim()}>
      <Icon aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.8} />
      <span>{label}</span>
    </span>
  );
}
