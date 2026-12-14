/**
 * A heading of two sentences, such as "Move the slider. See what you'll really pay.": the second
 * sentence is set in a lighter tone of the same upright face. One sentence renders as it is.
 */
export function TwoTone({ text }: { text: string }) {
  const parts = /^(.+?[.?!।])\s+(.+)$/u.exec(text);
  if (!parts) return text;
  return (
    <>
      {parts[1]} <span className="tone">{parts[2]}</span>
    </>
  );
}
