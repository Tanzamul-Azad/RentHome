import { ViewTransition, type ReactNode } from 'react';

/**
 * Wraps a page so route changes animate (CSS in globals.css):
 * - links tagged `nav-forward` / `nav-back` slide a little in that direction;
 * - any other navigation between pages cross-fades with a small rise.
 * Same-route updates (filters, Suspense reveals) do not animate here.
 * It sits in each page, not in a layout: layouts persist, so they never enter or exit.
 */
const motion = { 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', default: 'page' };

export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={motion} exit={motion} default="none">
      {children}
    </ViewTransition>
  );
}
