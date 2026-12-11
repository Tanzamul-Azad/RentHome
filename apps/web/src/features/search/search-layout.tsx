import type { ReactNode } from 'react';

interface SearchLayoutProps {
  filters: ReactNode;
  map: ReactNode;
  children: ReactNode;
}

/**
 * List and map split (60 / 40) from 1024 px. Below that the list runs full width and the map
 * opens full screen from a floating pill, so the list keeps room at the bottom for it.
 */
export function SearchLayout({ filters, map, children }: SearchLayoutProps) {
  return (
    <>
      <main
        id="main"
        className="mx-auto w-[min(1440px,100%-32px)] pb-28 md:w-[min(1440px,100%-48px)] lg:pb-16"
      >
        <div className="pt-3 pb-5 md:py-5">{filters}</div>
        <div className="lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-6">
          <section id="results" aria-labelledby="results-heading" data-results>
            {children}
          </section>
          <aside>
            {/* Fits the first screen under the filters, then stays in view while the list scrolls. */}
            <div className="lg:sticky lg:top-[5.5rem] lg:h-[calc(100dvh-10.75rem)]">{map}</div>
          </aside>
        </div>
      </main>
    </>
  );
}
