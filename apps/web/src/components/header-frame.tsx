'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { cn } from '@findspace/ui/cn';

interface HeaderFrameProps {
  /** Over the landing's photo: clear glass with white text, until the photo has scrolled away. */
  float: boolean;
  /** Solid navy, one frame with the workspace's rail under it. */
  desk: boolean;
  children: ReactNode;
}

export function HeaderFrame({ float, desk, children }: HeaderFrameProps) {
  const [over, setOver] = useState(float);

  useEffect(() => {
    if (!float) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      setOver(window.scrollY < window.innerHeight - 96);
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
  }, [float]);

  return (
    <header
      // The floating bar carries the name itself: on this wrapper it would switch the bar's blur off.
      style={float ? undefined : { viewTransitionName: 'site-header' }}
      data-over={over || desk || undefined}
      className={cn(
        'group/header',
        float
          ? 'fixed inset-x-0 top-3 z-50 px-3 md:top-5 md:px-6'
          : desk
            ? 'sticky top-0 z-40 bg-navy text-canvas [--page:100%]'
            : 'sticky top-0 z-40 border-b border-line bg-canvas/98 backdrop-blur-md',
      )}
    >
      {children}
    </header>
  );
}
