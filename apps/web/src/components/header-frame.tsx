'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@renthome/ui/cn';

interface HeaderFrameProps {
  /** Over the landing's photo: clear glass with white text, until the photo has scrolled away. */
  float: boolean;
  /** Makes room while people read down the page, and comes back as soon as they scroll up. */
  tucks: boolean;
  children: ReactNode;
}

export function HeaderFrame({ float, tucks, children }: HeaderFrameProps) {
  const header = useRef<HTMLElement>(null);
  const [over, setOver] = useState(float);
  const [tucked, setTucked] = useState(false);

  useEffect(() => {
    if (!float && !tucks) return;
    let last = window.scrollY;
    let frame = 0;
    const read = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      setOver(float && y < window.innerHeight - 96);
      if (!tucks || Math.abs(y - last) < 8) return;
      const inUse = header.current?.querySelector(':focus-visible, [aria-expanded="true"]');
      setTucked(y > last && y > 160 && !inUse);
      last = y;
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(read);
    };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, [float, tucks]);

  return (
    <header
      ref={header}
      onFocus={() => setTucked(false)}
      style={{ viewTransitionName: 'site-header' }}
      data-site-header=""
      data-over={over || undefined}
      data-tucked={tucked || undefined}
      className={cn(
        'group/header transition-transform duration-300 ease-soft data-tucked:-translate-y-[calc(100%+5rem)] motion-reduce:transition-none',
        float
          ? 'fixed inset-x-0 top-3 z-50 px-3 md:top-5 md:px-6'
          : 'sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur-md',
      )}
    >
      {children}
    </header>
  );
}
