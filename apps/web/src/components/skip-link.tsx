/** First stop for a keyboard: past the header, straight to the page. Hidden until it has focus. */
export function SkipLink({ label }: { label: string }) {
  return (
    <a
      href="#main"
      className="fixed top-3 left-3 z-50 -translate-y-20 rounded-full bg-ink px-5 py-3 text-sm text-canvas outline-offset-0 focus:translate-y-0 focus:outline-2 focus:outline-canvas"
    >
      {label}
    </a>
  );
}
