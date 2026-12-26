'use client';

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@findspace/ui/cn';
import { SplitView } from '@/components/split-view';
import { secondary } from '@/features/workspace/shared';
import type { DeskProps } from './desk-props';
import { QueueList, type QueueItem } from './queue-list';
import { go, useRoute } from './route';

/** One case in a queue; `words` is what the search looks through. */
export type Case = QueueItem & { words: string };

/** Longer lists than this get a search. */
const EASY_TO_SCAN = 5;

const plain = (text: string) => text.normalize().toLowerCase();

/**
 * A queue beside the case being worked on, longest wait first. The first one is open from the
 * start, and the next one opens when it is done. Phones show the list first, then one case, and
 * their back button returns to the list.
 */
export function Cases({
  at,
  cases,
  more,
  search,
  looking = false,
  onQuery,
  data,
  children,
}: {
  /** The queue's own address; the open case follows it. */
  at: string[];
  cases: Case[];
  /** How many more wait behind these. */
  more: number;
  /** What the search looks through, when it is not places. */
  search?: string;
  /** The server is still searching the cases behind these. */
  looking?: boolean;
  onQuery?: (query: string) => void;
  data: DeskProps;
  children: (id: string) => ReactNode;
}) {
  const { d, t } = data;
  const selected = useRoute()[at.length];
  const [query, setQuery] = useState('');
  const work = useRef<HTMLDivElement>(null);
  const listAt = useRef(0);
  const items = cases.filter(({ words }) => plain(words).includes(plain(query.trim())));
  // A finished case leaves the list, and with it the choice: phones are back at the list.
  const chosen = items.find(({ id }) => id === selected)?.id;
  const current = chosen ?? (selected && looking ? undefined : items[0]?.id);
  const before = useRef(chosen);
  useLayoutEffect(() => {
    if (before.current === chosen) return;
    before.current = chosen;
    // Below 1024 px a case takes the list's place: it opens at its own start, and going back
    // returns to the same spot in the list.
    const stacked = matchMedia('(width < 64rem)').matches;
    if (chosen) work.current?.focus({ preventScroll: true });
    if (!stacked) window.scrollTo({ top: 0 });
    else if (chosen) work.current?.scrollIntoView();
    else window.scrollTo({ top: listAt.current });
  }, [chosen]);
  return (
    <SplitView
      name="queue"
      remembered={data.queue}
      share={68}
      min={52}
      max={76}
      text={{ resize: t.resize, hide: t.hideList, show: t.showList }}
      main={
        <div
          ref={work}
          tabIndex={-1}
          className={cn('scroll-mt-20 outline-none', !chosen && 'max-lg:hidden')}
        >
          <button
            type="button"
            onClick={() => go(...at)}
            className={cn(secondary, 'mb-4 gap-2 lg:hidden')}
          >
            <ArrowLeft aria-hidden="true" className="size-4.5" strokeWidth={1.7} />
            {d.back}
          </button>
          {current && <div key={current}>{children(current)}</div>}
        </div>
      }
      side={
        <div className={cn('h-full', chosen && 'max-lg:hidden')}>
          <QueueList
            items={items}
            current={current}
            more={more}
            query={cases.length > EASY_TO_SCAN ? query : null}
            looking={looking}
            onQuery={(next) => {
              setQuery(next);
              onQuery?.(next);
            }}
            onSelect={(id) => {
              listAt.current = window.scrollY;
              go(...at, id);
            }}
            label={search ?? d.search}
            data={data}
          />
        </div>
      }
    />
  );
}
