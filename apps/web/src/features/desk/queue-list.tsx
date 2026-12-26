import { fill, formatNumber } from '@findspace/i18n/format';
import { ImageOff } from 'lucide-react';
import { cn } from '@findspace/ui/cn';
import { ListingPhoto } from '@/features/listing/listing-photo';
import type { DeskProps } from './desk-props';
import { SearchBox } from './search-box';

export interface QueueItem {
  id: string;
  title: string;
  /** Under the title: the price and who sent it, or what was reported. */
  detail: string;
  /** How long it has waited. */
  when: string;
  /** Left out when the thing has no picture; null when it should have one. */
  photo?: string | null;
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
  looking,
  onQuery,
  onSelect,
  label,
  data: { d, locale },
}: {
  items: QueueItem[];
  current: string | undefined;
  /** How many more wait behind these; they come up as these are decided. */
  more: number;
  /** Null hides the search: a handful is quicker to read than to search. */
  query: string | null;
  looking: boolean;
  onQuery: (query: string) => void;
  onSelect: (id: string) => void;
  /** What the search looks through. */
  label: string;
  data: DeskProps;
}) {
  return (
    <div className="flex flex-col lg:sticky lg:top-[5.5rem] lg:max-h-[calc(100dvh-7rem)]">
      {query !== null && (
        <div className="mb-3 shrink-0">
          <SearchBox label={label} clear={d.clear} value={query} onChange={onQuery} />
        </div>
      )}
      {items.length === 0 && (
        <p role="status" className="py-6 text-muted">
          {looking ? d.loading : d.noMatches}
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
              {item.photo !== undefined && <Thumb photo={item.photo} className="h-16 w-20" />}
              <span className="min-w-0 flex-1 text-sm md:max-lg:grid md:max-lg:grid-cols-[minmax(0,1fr)_auto] md:max-lg:gap-x-6">
                <span className="block text-[15px] leading-snug font-medium text-ink">
                  {item.title}
                </span>
                <span className="line-clamp-2 text-muted tabular-nums md:max-lg:col-start-1">
                  {item.detail}
                </span>
                <span className="block text-muted md:max-lg:col-start-2 md:max-lg:row-start-1">
                  {item.when}
                </span>
                {item.flag && (
                  <span className="mt-1 block text-accent md:max-lg:col-start-1">{item.flag}</span>
                )}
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
