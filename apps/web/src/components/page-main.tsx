import type { ReactNode } from 'react';
import { PageTransition } from './page-transition';

/** A page's own content: the part that animates between routes, under the shared header. */
export function PageMain({ children }: { children: ReactNode }) {
  return (
    <PageTransition>
      <main id="main" className="page-width mx-auto">
        {children}
      </main>
    </PageTransition>
  );
}
