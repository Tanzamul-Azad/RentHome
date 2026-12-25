import type { ReactNode } from 'react';
import { FoldingBar } from '@/components/folding-bar';
import { SplitView } from '@/components/split-view';
import type { Dictionary } from '@/i18n/dictionary';

interface SearchLayoutProps {
  filters: ReactNode;
  map: ReactNode;
  /** The search in words, for the folded filters. */
  sentence: string;
  /** The list and map split this visitor chose before. */
  split: string | undefined;
  t: Dictionary['panels'];
  children: ReactNode;
}

/**
 * The filters, then list and map side by side from 1024 px. The divider can be dragged and the map
 * folded away; the filters fold into a pill once they scroll off. Below 1024 px the list runs full
 * width and the map opens full screen from the results header.
 */
export function SearchLayout({ filters, map, sentence, split, t, children }: SearchLayoutProps) {
  return (
    <main
      id="main"
      className="mx-auto w-[min(1440px,100%-32px)] pb-28 md:w-[min(1440px,100%-48px)] lg:pb-16"
    >
      <FoldingBar summary={sentence} open={t.openFilters}>
        {filters}
      </FoldingBar>
      <SplitView
        name="map"
        remembered={split}
        share={60}
        min={42}
        max={72}
        text={{ resize: t.resize, hide: t.hideMap, show: t.showMap }}
        main={
          <section id="results" aria-labelledby="results-heading" data-results>
            {children}
          </section>
        }
        side={
          // Fits the first screen under the filters, then stays in view while the list scrolls.
          <aside className="h-full">
            <div className="lg:sticky lg:top-[5.5rem] lg:h-[calc(100dvh-10.75rem)]">{map}</div>
          </aside>
        }
      />
    </main>
  );
}
