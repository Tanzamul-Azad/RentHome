'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import Link, { useLinkStatus } from 'next/link';
import { ChevronDown } from 'lucide-react';
import { buttonStyles } from '@findspace/ui/button';
import { cn } from '@findspace/ui/cn';

interface ResultsFooterProps {
  /** "Showing 20 of 57". */
  showing: string;
  /** "Show 20 more", or null at the end of the list. */
  more: { label: string; loading: string; href: string } | null;
  /** The index of the first card on the newest page; focus goes there after "Show more". */
  firstNew: number;
  /** Read out once the new cards are in: "20 more places shown". */
  added: string;
  /** What to show once every match is open. */
  end: ReactNode;
}

/* Set when this tab pressed "Show more", so a plain reload of ?shown=40 does not move focus. */
let pressed = false;

/**
 * "Show more" is a real link (`?shown=40`), so it works before the page's code loads and Back
 * returns to the same length. After it, focus moves to the first new card and the count is read out.
 */
export function ResultsFooter({ showing, more, firstNew, added, end }: ResultsFooterProps) {
  const live = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (!pressed) return;
    pressed = false;
    const link = document.querySelector<HTMLAnchorElement>(
      `[data-result-index="${firstNew}"] h2 a`,
    );
    link?.focus({ preventScroll: true });
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    link?.closest('li')?.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
    if (live.current) live.current.textContent = added;
  }, [firstNew, added]);

  return (
    <div className="mt-8 max-md:mt-6">
      <p ref={live} aria-live="polite" className="sr-only" />
      {more ? (
        <div className="flex flex-col items-center gap-3">
          <p className="text-sm text-muted tabular-nums">{showing}</p>
          <Link
            href={more.href}
            scroll={false}
            onClick={() => {
              pressed = true;
            }}
            className={cn(
              buttonStyles({ variant: 'secondary', size: 'md' }),
              'min-w-48 bg-surface max-md:w-full',
            )}
          >
            <MoreLabel label={more.label} loading={more.loading} />
          </Link>
        </div>
      ) : (
        end
      )}
    </div>
  );
}

function MoreLabel({ label, loading }: { label: string; loading: string }) {
  const { pending } = useLinkStatus();
  return (
    <>
      <ChevronDown
        aria-hidden="true"
        strokeWidth={1.75}
        className={cn(
          'transition-[transform,opacity] duration-200',
          pending && 'translate-y-0.5 opacity-60',
        )}
      />
      <span>{pending ? loading : label}</span>
    </>
  );
}
