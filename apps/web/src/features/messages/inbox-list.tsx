import Link from 'next/link';
import type { Conversation } from '@renthome/contracts';
import { ImageOff, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { fill, formatAgo, formatNumber } from '@renthome/i18n/format';
import { cn } from '@renthome/ui/cn';
import { ListingPhoto } from '@/features/listing/listing-photo';
import { samplePhoto } from '@/features/listing/sample-photo';
import type { MessagesProps } from './messages-page';
import { placeName } from './place-name';

/** The conversations, latest first. Folded on a computer it keeps only the photos and the dots. */
export function InboxList({
  rows,
  current,
  folded,
  onFold,
  data,
}: {
  rows: Conversation[];
  current: string | undefined;
  folded: boolean;
  onFold: () => void;
  data: MessagesProps;
}) {
  const { t, locale, words, panels } = data;
  const now = new Date();
  const Icon = folded ? PanelLeftOpen : PanelLeftClose;
  return (
    <nav aria-label={t.title} className="flex h-full min-h-0 flex-col">
      <header
        className={cn(
          'flex items-center justify-between gap-3 border-b border-line px-4 py-4 md:px-5',
          folded && 'lg:justify-center lg:px-2',
        )}
      >
        <p
          className={cn(
            'text-2xl tracking-tight text-ink md:text-[1.75rem]',
            folded && 'lg:sr-only',
          )}
        >
          {t.title}
        </p>
        <button
          type="button"
          aria-expanded={!folded}
          aria-label={folded ? panels.showList : panels.hideList}
          title={folded ? panels.showList : panels.hideList}
          onClick={onFold}
          className="grid size-11 place-items-center rounded-full text-navy hover:bg-subtle max-lg:hidden"
        >
          <Icon aria-hidden="true" className="size-5" strokeWidth={1.6} />
        </button>
      </header>
      <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto overscroll-contain">
        {rows.map((row) => {
          const person = row.with?.firstName[locale] ?? t.gone;
          const place = placeName(row.place, words, locale);
          return (
            <li key={row.id}>
              <Link
                href={`/${locale}/messages/${row.id}`}
                aria-current={row.id === current ? 'page' : undefined}
                title={folded ? `${person} · ${place}` : undefined}
                className={cn(
                  'flex items-start gap-3.5 p-3.5 -outline-offset-2 hover:bg-subtle aria-[current]:bg-tint-sky md:px-5',
                  folded && 'lg:justify-center lg:px-2',
                )}
              >
                <span className="relative h-14 w-16 shrink-0">
                  <span className="absolute inset-0 overflow-hidden rounded-sm bg-tint-mist">
                    {row.place.photoUrl ? (
                      <ListingPhoto
                        src={samplePhoto(row.place.photoUrl)}
                        alt=""
                        unavailable=""
                        sizes="80px"
                      />
                    ) : (
                      <ImageOff
                        aria-hidden="true"
                        className="absolute inset-0 m-auto size-5 text-muted"
                      />
                    )}
                  </span>
                  {row.unread > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-1 -right-1 size-3.5 rounded-full border-2 border-surface bg-accent"
                    />
                  )}
                </span>
                <span className={cn('min-w-0 flex-1', folded && 'lg:sr-only')}>
                  <span className="flex items-baseline justify-between gap-3">
                    <span
                      className={cn(
                        'truncate text-ink',
                        row.unread ? 'font-semibold' : 'font-medium',
                      )}
                    >
                      {person}
                    </span>
                    {row.last && (
                      <span className="shrink-0 text-xs text-muted">
                        {formatAgo(new Date(row.last.at), now, locale)}
                      </span>
                    )}
                  </span>
                  <span className="block truncate text-sm text-muted">{place}</span>
                  {row.last && (
                    <span
                      className={cn(
                        'mt-0.5 block truncate text-sm',
                        row.unread ? 'font-medium text-ink' : 'text-muted',
                      )}
                    >
                      {row.last.mine ? fill(t.you, { text: row.last.text }) : row.last.text}
                    </span>
                  )}
                  {row.unread > 0 && (
                    <span className="sr-only">
                      {fill(t.unread, { n: formatNumber(row.unread, locale) })}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
