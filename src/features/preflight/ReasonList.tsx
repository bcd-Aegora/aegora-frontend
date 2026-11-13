import { splitReason } from "./reasonText";

/** Policy reasons as sentences, each with its machine code kept as quiet secondary text. */
export function ReasonList({ reasons, className = "" }: { reasons: readonly string[]; className?: string }) {
  return (
    <ul className={`space-y-2 text-sm ${className}`.trim()}>
      {reasons.map((reason) => {
        const { code, text } = splitReason(reason);
        return (
          <li key={reason} className="break-words">
            {text}
            {code && code !== text ? (
              <span className="ml-2 font-mono text-xs text-brand-muted">{code}</span>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
