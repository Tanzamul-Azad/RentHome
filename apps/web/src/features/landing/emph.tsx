/** Renders "a *real* building" with the starred words as the landing's accent <em>. */
export function Emph({ text, className = 'it' }: { text: string; className?: string }) {
  return text.split(/\*([^*]+)\*/).map((part, i) =>
    i % 2 === 1 ? (
      <em key={i} className={className}>
        {part}
      </em>
    ) : (
      part
    ),
  );
}
