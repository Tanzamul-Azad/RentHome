'use client';

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { ArrowDownUp, ChevronDown } from 'lucide-react';
import { cn } from '@findspace/ui/cn';
import { chipBase, chipState } from './chip';

interface MenuProps {
  prefix: string;
  label: string;
  active: boolean;
  align?: 'start' | 'end';
  /** Phone: an icon stands in for the visible prefix, which stays for screen readers. */
  compact?: boolean;
  /**
   * chip: a filled pill. field: a two-line segment inside the search bar (label over value).
   * quiet: text with an icon, for sort, so it never reads as a filter.
   */
  variant?: 'chip' | 'field' | 'quiet';
  /** Three columns, for a long list. */
  wide?: boolean;
  children: ReactNode;
}

/**
 * A native disclosure menu of links, so it opens and works before hydration. Once hydrated it
 * also closes on Escape (focus back on the button), on a tap outside, and when a choice is made.
 */
export function Menu({
  prefix,
  label,
  active,
  align = 'start',
  compact = false,
  variant = 'chip',
  wide = false,
  children,
}: MenuProps) {
  const details = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      const menu = details.current;
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) {
        menu.open = false;
      }
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, []);

  const closeOnEscape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !details.current?.open) return;
    details.current.open = false;
    summary.current?.focus();
  };
  const close = () => {
    if (details.current) details.current.open = false;
  };

  return (
    <details ref={details} onKeyDown={closeOnEscape} className="motion-menu group relative">
      <summary
        ref={summary}
        className={cn(
          'cursor-pointer list-none [&::-webkit-details-marker]:hidden',
          variant === 'chip' && [chipBase, chipState(active), compact && 'h-11 px-3.5'],
          variant === 'field' &&
            'relative flex h-14 min-w-36 items-center justify-between gap-3 rounded-full px-5 text-left hover:bg-subtle group-open:bg-subtle',
          variant === 'quiet' &&
            'inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-medium text-navy hover:bg-subtle',
        )}
      >
        {(compact || variant === 'quiet') && (
          <ArrowDownUp aria-hidden="true" className="size-4 text-muted" strokeWidth={1.75} />
        )}
        {variant === 'field' ? (
          <span className="grid leading-tight">
            <span className="text-xs text-muted">{prefix}</span>
            <span className={cn('text-sm font-medium', active ? 'text-navy' : 'text-ink')}>
              {label}
            </span>
          </span>
        ) : (
          <>
            <span className={compact ? 'sr-only' : 'text-muted'}>{prefix}:</span>
            {label}
          </>
        )}
        <ChevronDown
          aria-hidden="true"
          className="size-4 shrink-0 text-muted group-open:rotate-180"
          strokeWidth={1.75}
        />
      </summary>
      <ul
        onClick={close}
        className={cn(
          'absolute top-[calc(100%+8px)] z-30 rounded-md border border-line bg-surface p-1.5 shadow-float',
          wide ? 'grid w-[34rem] grid-cols-3' : 'min-w-48',
          align === 'end' ? 'right-0' : 'left-0',
        )}
      >
        {children}
      </ul>
    </details>
  );
}
