'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { cn } from '@renthome/ui/cn';

interface FoldingBarProps {
  /** What the folded bar says: the search as a sentence. */
  summary: string;
  /** What pressing the pill does, for screen readers. */
  open: string;
  children: ReactNode;
}

/**
 * Filters that fold away. Once they have scrolled off the top, a small pill says what is being
 * searched; pressing it brings the same filters down over the page, and scrolling on folds them again.
 */
export function FoldingBar({ summary, open: openLabel, children }: FoldingBarProps) {
  const place = useRef<HTMLDivElement>(null);
  const [passed, setPassed] = useState(false);
  const [open, setOpen] = useState(false);
  const [height, setHeight] = useState<number>();

  useEffect(() => {
    if (!place.current) return;
    const watch = new IntersectionObserver(([entry]) => {
      const away = !!entry && !entry.isIntersecting && entry.boundingClientRect.top < 0;
      setPassed(away);
      if (!away) setOpen(false);
    });
    watch.observe(place.current);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const from = window.scrollY;
    const onScroll = () => {
      // A menu or sheet opened from the bar keeps it down.
      const inUse = place.current?.querySelector('[aria-expanded="true"], [open]');
      if (Math.abs(window.scrollY - from) > 120 && !inUse) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    const onPress = (event: PointerEvent) =>
      !place.current?.contains(event.target as Node) && setOpen(false);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPress);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPress);
    };
  }, [open]);

  const down = passed && open;
  return (
    // Holds its height while the filters are lifted out, so the list below never jumps.
    <div ref={place} style={down ? { height } : undefined}>
      <div
        id="search-filters"
        className={cn(
          down &&
            'fixed inset-x-0 top-0 z-40 border-b border-line bg-canvas shadow-float motion-safe:animate-drop-in',
        )}
      >
        <div
          className={cn(
            'pt-3 pb-4 md:py-5',
            down && 'mx-auto w-[min(1440px,100%-32px)] md:w-[min(1440px,100%-48px)]',
          )}
        >
          {children}
        </div>
      </div>
      <button
        type="button"
        aria-expanded={down}
        aria-controls="search-filters"
        inert={!passed || open}
        onClick={() => {
          setHeight(place.current?.offsetHeight);
          setOpen(true);
        }}
        className={cn(
          'fixed top-3 left-1/2 z-30 flex h-11 max-w-[min(34rem,calc(100vw-2rem))] -translate-x-1/2 items-center gap-2.5 rounded-full border border-line bg-surface/90 pr-3 pl-4 text-sm font-medium text-ink shadow-float backdrop-blur-xl transition-[opacity,translate] duration-300 ease-soft hover:border-navy motion-reduce:transition-none',
          // The header comes back on the way up; the pill then waits under it.
          '[html:has([data-site-header]:not([data-tucked]))_&]:translate-y-16',
          (!passed || open) && 'pointer-events-none -translate-y-6! opacity-0',
        )}
      >
        <Search aria-hidden="true" className="size-4 shrink-0 text-navy" strokeWidth={1.75} />
        <span className="truncate">{summary}</span>
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted" strokeWidth={1.75} />
        <span className="sr-only">{openLabel}</span>
      </button>
    </div>
  );
}
