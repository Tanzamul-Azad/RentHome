import { useEffect, useState } from 'react';

/** Less than this is the browser's own bars coming and going, not a keyboard. */
const KEYBOARD = 120;

/**
 * What the on-screen keyboard leaves of the screen, or undefined while it is closed. Browsers lay
 * the keyboard over the page, so a sheet of the full height would keep its input under it.
 */
export function useKeyboardRoom(on: boolean): { top: number; height: number } | undefined {
  const [room, setRoom] = useState<{ top: number; height: number }>();
  useEffect(() => {
    const view = window.visualViewport;
    if (!on || !view) return;
    const read = () => {
      const covered = window.innerHeight - view.height;
      // Zoomed in with two fingers, the view is smaller too: nothing covers the page then.
      const keyboard = view.scale === 1 && covered > KEYBOARD;
      setRoom(keyboard ? { top: view.offsetTop, height: view.height } : undefined);
    };
    read();
    view.addEventListener('resize', read);
    view.addEventListener('scroll', read);
    return () => {
      view.removeEventListener('resize', read);
      view.removeEventListener('scroll', read);
    };
  }, [on]);
  return on ? room : undefined;
}
