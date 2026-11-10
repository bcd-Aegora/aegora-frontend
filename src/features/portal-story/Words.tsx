import { Fragment } from "react";

type WordsProps = {
  text: string;
  className: string;
};

/**
 * Splits `text` on spaces and wraps each word in an inline-block `[data-word]` span so the
 * intro timeline can blur/translate words individually. Spaces stay as real text nodes
 * between the spans so wrapping and copy/paste behave like normal text.
 */
export function Words({ text, className }: WordsProps) {
  const words = text.split(" ");
  return (
    <>
      {words.map((word, index) => (
        <Fragment key={`${index}-${word}`}>
          {index > 0 ? " " : null}
          <span className={className} data-word="" style={{ display: "inline-block" }}>
            {word}
          </span>
        </Fragment>
      ))}
    </>
  );
}
