import React from "react";

interface EditorialHeadingProps {
  text: string;
  trailing?: React.ReactNode;
}

/**
 * Renders an editorial heading pairing tight geometric sans-serif on leading
 * words with accented Instrument Serif italic on the final word (matching the
 * "How I work." aesthetic).
 */
export function EditorialHeading({ text, trailing }: EditorialHeadingProps) {
  const trimmed = text.trim();
  const lastSpace = trimmed.lastIndexOf(" ");

  if (lastSpace === -1) {
    return (
      <>
        <span className="editorial-serif editorial-accent text-[1.16em] pr-1">
          {trimmed}
        </span>
        {trailing}
      </>
    );
  }

  const lead = trimmed.slice(0, lastSpace);
  const accent = trimmed.slice(lastSpace + 1);

  return (
    <>
      <span>{lead} </span>
      <span className="editorial-serif editorial-accent text-[1.16em] pr-1">
        {accent}
      </span>
      {trailing}
    </>
  );
}
