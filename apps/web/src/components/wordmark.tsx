/** The bharaghor name as it appears in every header: "ghor" set in the serif, in the accent on light grounds. */
export function Wordmark({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  return (
    <>
      bhara
      <i
        className={`font-serif text-[1.2em] font-normal ${tone === 'light' ? 'text-accent group-data-over/header:text-canvas' : ''}`}
      >
        ghor
      </i>
    </>
  );
}
