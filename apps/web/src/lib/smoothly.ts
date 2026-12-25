import { flushSync } from 'react-dom';

/**
 * Applies a layout change as one soft cross-fade. The browser fades two pictures of the page, so no
 * width is animated and nothing is laid out twice.
 */
export function smoothly(update: () => void) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    update();
    return;
  }
  document.startViewTransition(() => flushSync(update));
}
