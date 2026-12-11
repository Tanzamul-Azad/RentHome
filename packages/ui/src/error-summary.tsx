'use client';

import { useEffect, useRef } from 'react';
import { CircleAlert } from 'lucide-react';

export interface SummaryItem {
  /** The id of the field (or fieldset) to jump to. */
  target: string;
  message: string;
}

interface ErrorSummaryProps {
  title: string;
  items: SummaryItem[];
  /** Change it on every failed submit to move focus to the summary again. */
  attempt: number;
}

function focusTarget(target: string) {
  const element = document.getElementById(target);
  const focusable = element?.matches('input, textarea, select, button')
    ? element
    : element?.querySelector<HTMLElement>('input, textarea, select, button');
  focusable?.focus();
  element?.scrollIntoView({ block: 'center' });
}

/**
 * Shown at the top of a form when more than one thing is wrong after submit: how many, and a
 * link to each. Focus moves here so keyboard and screen-reader users hear it once.
 */
export function ErrorSummary({ title, items, attempt }: ErrorSummaryProps) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (attempt > 0) box.current?.focus();
  }, [attempt]);

  return (
    <div
      ref={box}
      tabIndex={-1}
      role="alert"
      className="rounded-md border border-accent/30 bg-accent-soft px-4 py-3.5 focus:outline-2 focus:outline-offset-2 focus:outline-accent"
    >
      <p className="flex items-center gap-2 font-medium text-accent">
        <CircleAlert aria-hidden="true" className="size-5" strokeWidth={1.75} />
        {title}
      </p>
      <ul className="mt-1 flex flex-col pl-7 text-[15px]">
        {items.map((item) => (
          <li key={item.target}>
            {/* Each link is a 44 px row, so stacked links are easy to tap apart on a phone. */}
            <a
              href={`#${item.target}`}
              onClick={(event) => {
                event.preventDefault();
                focusTarget(item.target);
              }}
              className="flex min-h-11 items-center py-1 text-ink underline underline-offset-2 hover:text-accent"
            >
              {item.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
