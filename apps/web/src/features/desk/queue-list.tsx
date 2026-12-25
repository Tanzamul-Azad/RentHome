import { fill, formatNumber } from '@renthome/i18n/format';
import { ImageOff, Search, X } from 'lucide-react';
import { cn } from '@renthome/ui/cn';
import { ListingPhoto } from '@/features/listing/listing-photo';
import type { DeskProps } from './desk-props';

export interface QueueItem {
  id: string;
  title: string;
  /** Under the title: the price and who sent it, or what was reported. */
  detail: string;
  /** How long it has waited. */
  when: string;
  photo: string | null;
  /** The strongest thing to look at closer. */
  flag?: string | undefined;
}

/** A place's small photo, or a mark that there is none. */
export function Thumb({ photo, className }: { photo: string | null; className?: string }) {
  return (
    <span
      className={cn('relative block shrink-0 overflow-hidden rounded-sm bg-tint-mist', className)}
    >
      {photo ? (
        <ListingPhoto src={photo} alt="" unavailable="" sizes="96px" />
      ) : (
        <span className="grid h-full place-items-center text-muted">
          <ImageOff aria-hidden="true" className="size-5" strokeWidth={1.5} />
        </span>
      )}
    </span>
  );
}

/** Everything waiting, longest wait first, with a search once the list is long. */
export function QueueList({
  items,
  current,
  more,
  query,
  onQuery,
  onSelect,
  data: { d, locale },
}: {
  items: QueueItem[];
  current: string | undefined;
  /** How many more wait behind these; they come up as these are decided. */
  more: number;
  /** Null hides the search: a handful is quicker to read than to search. */
  query: string | null;
  onQuery: (query: string) => void;
  onSelect: (id: string) => void;
  data: DeskProps;
}) {
  return (
    <div className="flex flex-col lg:sticky lg:top-[5.5rem] lg:max-h-[calc(100dvh-7rem)]">
      {query !== null && (
        <div className="relative mb-3 shrink-0">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-3.5 left-3 size-5 text-muted"
            strokeWidth={1.6}
          />
          <input
            type="search"
            aria-label={d.search}
            placeholder={d.search}
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            className="ui-input px-10 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              aria-label={d.clear}
              onClick={() => onQuery('')}
              className="absolute top-0.5 right-0.5 grid size-11 place-items-center text-muted hover:text-ink"
            >
              <X aria-hidden="true" className="size-4.5" />
            </button>
          )}
        </div>
      )}
      {items.length === 0 && (
        <p role="status" className="py-6 text-muted">
          {d.noMatches}
        </p>
      )}
      <ul className="divide-y divide-line overflow-x-hidden overflow-y-auto overscroll-contain rounded-lg border border-line-strong bg-surface empty:hidden">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              aria-current={item.id === current ? 'true' : undefined}
              onClick={() => onSelect(item.id)}
              className="flex w-full items-start gap-3.5 p-3.5 text-left -outline-offset-2 hover:bg-subtle lg:aria-current:bg-tint-sky"
            >
              <Thumb photo={item.photo} className="h-16 w-20" />
              <span className="min-w-0 flex-1 text-sm">
                <span className="block text-[15px] leading-snug font-medium text-ink">
                  {item.title}
                </span>
                <span className="block text-muted tabular-nums">{item.detail}</span>
                <span className="block text-muted">{item.when}</span>
                {item.flag && <span className="mt-1 block text-accent">{item.flag}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {more > 0 && (
        <p className="pt-3 text-sm text-muted">{fill(d.more, { n: formatNumber(more, locale) })}</p>
      )}
    </div>
  );
}
