/**
 * A statement that lights up word by word while its section stays pinned.
 * Pure CSS scroll-driven animation (see `.scrub` in styles/marketing.css): no JS, no listeners.
 * Browsers without animation-timeline, and reduced-motion users, get plain fully visible text.
 */
export function ScrubText({ text }: { text: string }) {
  const words = text.split(" ");
  const count = words.length;
  return (
    <div className="scrub">
      <div className="scrub-pin">
        <p className="mx-auto max-w-5xl px-[7vw] font-display text-[clamp(1.9rem,4.2vw,3.6rem)] leading-[1.12] font-medium tracking-[-0.035em] text-brand-indigo">
          {words.map((word, i) => {
            // Words light up in sequence across the first 85% of the pinned range.
            const start = (i / count) * 85;
            return (
              <span
                key={`${word}-${i}`}
                className="scrub-word inline-block pr-[0.28em]"
                style={
                  { "--s": `${start.toFixed(1)}%`, "--e": `${(start + 12).toFixed(1)}%` } as React.CSSProperties
                }
              >
                {word}
              </span>
            );
          })}
        </p>
      </div>
    </div>
  );
}
