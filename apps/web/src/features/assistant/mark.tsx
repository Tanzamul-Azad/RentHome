/** The assistant's face: a To-Let board on its string, which talks. */
export function AssistantMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M8.2 6.5 12 2.6l3.8 3.9" />
      <path d="M6.5 6.5h11a3 3 0 0 1 3 3v5.2a3 3 0 0 1-3 3h-6.1L7.6 21v-3.3H6.5a3 3 0 0 1-3-3V9.5a3 3 0 0 1 3-3Z" />
      <path d="M9 11.2v1.4M15 11.2v1.4" strokeWidth="2.2" />
    </svg>
  );
}
