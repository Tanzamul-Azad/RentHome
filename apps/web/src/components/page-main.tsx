import type { ReactNode } from 'react';
import { PageTransition } from './page-transition';

/** A page's own content: the part that animates between routes, under the shared header. */
export function PageMain({ children }: { children: ReactNode }) {
  return (
    <PageTransition>
      <main id="main" className="mx-auto w-[min(1440px,100%-32px)] md:w-[min(1440px,100%-48px)]">
        {children}
      </main>
    </PageTransition>
  );
}
