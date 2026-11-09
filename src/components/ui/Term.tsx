import { useId } from "react";
import { GLOSSARY, type GlossaryKey } from "@/lib/domain/glossary";

/**
 * A word with a quiet dotted underline that explains itself on hover or keyboard focus.
 * The definition comes from the shared glossary, so it matches Settings. It is a hint only:
 * nothing important is hidden inside it, and the page still reads fine without it.
 */
export function Term({ id, children }: { id: GlossaryKey; children?: React.ReactNode }) {
  const tipId = useId();
  const entry = GLOSSARY[id];
  return (
    <span className="term" tabIndex={0} aria-describedby={tipId}>
      {children ?? entry.term}
      <span role="tooltip" id={tipId} className="term-tip">
        <strong>{entry.term}.</strong> {entry.meaning}
      </span>
    </span>
  );
}
