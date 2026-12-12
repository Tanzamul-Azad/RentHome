'use client';

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { ArrowDownUp, ChevronDown } from 'lucide-react';
import { cn } from '@renthome/ui/cn';
import { chipBase, chipState } from './chip';

interface MenuProps {
  prefix: string;
  label: string;
  active: boolean;
  align?: 'start' | 'end';
  /** Phone: an icon stands in for the visible prefix, which stays for screen readers. */
  compact?: boolean;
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
          chipBase,
          chipState(active),
          'cursor-pointer list-none [&::-webkit-details-marker]:hidden',
          compact && 'h-11 px-3.5',
        )}
      >
        {compact && (
          <ArrowDownUp aria-hidden="true" className="size-4 text-muted" strokeWidth={1.75} />
        )}
        <span className={compact ? 'sr-only' : 'text-muted'}>{prefix}:</span>
        {label}
        <ChevronDown
          aria-hidden="true"
          className="size-4 group-open:rotate-180"
          strokeWidth={1.75}
        />
      </summary>
      <ul
        onClick={close}
        className={cn(
          'absolute top-[calc(100%+8px)] z-30 min-w-48 rounded-md border border-line bg-surface p-1.5 shadow-float',
          align === 'end' ? 'right-0' : 'left-0',
        )}
      >
        {children}
      </ul>
    </details>
  );
}
