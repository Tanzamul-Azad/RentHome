'use client';

import { samplePhoto } from '@/features/listing/sample-photo';
import { formatTotal } from '../listing/format-total';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Check, Columns2, Plus } from 'lucide-react';
import { costOf, PAGE_SIZE, placeName, type ListingDetail } from '@findspace/contracts';
import { fill, formatAgo, formatNumber } from '@findspace/i18n/format';
import { Button, buttonStyles } from '@findspace/ui/button';
import { cn } from '@findspace/ui/cn';
import { ListingCard } from '../search/listing-card';
import { ResultsFooter } from '../search/results-footer';
import { saveOrRemove } from './save-actions';
import { ComparePlaces } from './compare-places';
import { CompareTray } from './compare-tray';
import { useSavedDetails } from './saved-details';
import { SavedSkeleton, type SavedProps } from './saved-workspace';

function savedPlace(listing: ListingDetail, now: Date, { locale, text }: SavedProps) {
  const t = text.listing;
  const cost = costOf(listing);
  const amount = (value: number) => formatTotal(value, cost.monthlyIsPartial, locale, t.from);
  const title = fill(t.categoryIn, {
    category: t.category[listing.category],
    block: placeName(listing.block, locale),
  });
  return {
    listing: { ...listing, photoUrl: samplePhoto(listing.photoUrl) },
    cost,
    title,
    monthly: amount(cost.monthly),
    moveIn: cost.moveIn === null ? text.cost.unknown : amount(cost.moveIn),
    confirmed: fill(t.confirmed, { ago: formatAgo(new Date(listing.confirmedAt), now, locale) }),
  };
}

export type SavedPlace = ReturnType<typeof savedPlace>;

// Private selection and sort state stay in this history entry across Back, reload and language changes.
function updateQuery(changes: Record<string, string>) {
  const url = new URL(location.href);
  for (const [key, value] of Object.entries(changes)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  history.replaceState(null, '', url);
}

export default function SavedContent({ ids, ...props }: SavedProps & { ids: ReadonlySet<string> }) {
  const { locale, text, compare } = props;
  const s = text.saved;
  const params = useSearchParams();
  const [now] = useState(() => new Date());
  const sort = params.get('sort');
  const details = useSavedDetails(ids);
  const { places, missing } = useMemo(() => {
    const places: SavedPlace[] = [];
    const missing: string[] = [];
    if (details.status !== 'ready') return { places, missing };
    for (const id of ids) {
      const listing = details.detail(id);
      if (listing) places.push(savedPlace(listing, now, { locale, text, compare }));
      else missing.push(id);
    }
    if (sort === 'price') places.sort((a, b) => a.cost.monthly - b.cost.monthly);
    if (sort === 'fresh')
      places.sort((a, b) => b.listing.confirmedAt.localeCompare(a.listing.confirmedAt));
    return { places, missing };
  }, [ids, now, locale, text, compare, sort, details]);
  const requested = [...new Set(params.get('pick')?.split(','))];
  const selected = requested
    .flatMap((id) => places.find((p) => p.listing.id === id) ?? [])
    .slice(0, 2);
  const picks = selected.map((p) => p.listing.id);
  const base = `/${locale}/me/saved`;
  const shown = Number(params.get('shown'));
  const limit = Number.isSafeInteger(shown) && shown > PAGE_SIZE ? shown : PAGE_SIZE;
  const query = new URLSearchParams();
  if (sort === 'fresh' || sort === 'price') query.set('sort', sort);
  if (limit > PAGE_SIZE) query.set('shown', String(limit));
  if (picks.length) query.set('pick', picks.join(','));
  const suffix = query.toString();
  const listingQuery = `?from=${compare ? 'compare' : 'saved'}${suffix ? '&' + suffix : ''}`;
  const pick = (id: string, on: boolean) =>
    updateQuery({ pick: (on ? [...picks, id] : picks.filter((one) => one !== id)).join(',') });
  if (details.status === 'loading') return <SavedSkeleton label={s.loading} />;
  if (details.status === 'failed') {
    return (
      <div className="my-8 rounded-xl bg-tint-sky px-5 py-8 md:my-12 md:px-8">
        <p role="alert" className="text-lg text-navy">
          {s.error}
        </p>
        <Button className="mt-5" onClick={details.retry}>
          {s.retry}
        </Button>
      </div>
    );
  }
  if (compare) {
    return (
      <ComparePlaces
        {...props}
        places={selected}
        now={now}
        listingHref={(id) => `/${locale}/listing/${id}${listingQuery}`}
        back={base + (suffix ? `?${suffix}` : '')}
      />
    );
  }
  const more = new URLSearchParams(query);
  more.set('shown', String(limit + PAGE_SIZE));
  const n = (value: number) => formatNumber(value, locale);
  return (
    <div className="py-8 md:py-12">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="title-reveal text-[2rem] leading-tight tracking-[-0.03em] md:text-[2.75rem]">
            {s.title}
          </h1>
          <p className="mt-1 text-[17px] text-muted">
            {places.length === 1 ? s.oneMore : places.length ? s.choose : s.unavailable}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {places.length > 1 && (
            <label className="flex items-center gap-2 text-[15px]">
              {text.sort.label}
              <select
                className="h-11 cursor-pointer rounded-sm border border-line-strong bg-surface px-3"
                value={sort === 'fresh' || sort === 'price' ? sort : ''}
                onChange={(event) => updateQuery({ sort: event.target.value })}
              >
                <option value="">{s.recent}</option>
                <option value="price">{text.sort.price}</option>
                <option value="fresh">{text.sort.fresh}</option>
              </select>
            </label>
          )}
          <Link
            className={buttonStyles({ variant: 'secondary', size: 'md' })}
            href={`/${locale}/search`}
          >
            <Plus aria-hidden="true" />
            {s.other}
          </Link>
        </div>
      </header>
      <ul className="mt-6 grid gap-4 md:mt-8 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        {places.slice(0, limit).map(({ listing, title }, index) => {
          const id = listing.id;
          const picked = picks.includes(id);
          return (
            <li
              key={id}
              data-result-index={index}
              className={cn('min-w-0 rounded-lg', picked && 'ring-2 ring-navy')}
            >
              <ListingCard
                listing={listing}
                locale={locale}
                t={text.listing}
                results={text}
                now={now}
                priority={index === 0}
                why={[]}
                source={listingQuery}
                action={
                  places.length > 1 && (
                    <Button
                      variant={picked ? 'primary' : 'secondary'}
                      size="md"
                      block
                      className="disabled:pointer-events-auto"
                      aria-pressed={picked}
                      aria-label={`${picked ? s.picked : s.pick} · ${title}`}
                      disabled={!picked && picks.length === 2}
                      onClick={() => pick(id, !picked)}
                    >
                      {picked ? (
                        <Check className="motion-check" aria-hidden="true" />
                      ) : (
                        <Columns2 aria-hidden="true" />
                      )}
                      {picked ? s.picked : s.pick}
                    </Button>
                  )
                }
              />
            </li>
          );
        })}
      </ul>
      {places.length > PAGE_SIZE && (
        <ResultsFooter
          showing={fill(text.more.showing, {
            shown: n(Math.min(limit, places.length)),
            total: n(places.length),
          })}
          firstNew={limit - PAGE_SIZE}
          added={fill(text.more.added, {
            n: n(Math.min(PAGE_SIZE, places.length - (limit - PAGE_SIZE))),
          })}
          more={
            places.length > limit
              ? {
                  label: fill(text.more.button, {
                    n: n(Math.min(PAGE_SIZE, places.length - limit)),
                  }),
                  loading: text.more.loading,
                  href: `${base}?${more}`,
                }
              : null
          }
          end={
            <p className="text-center text-sm text-muted">
              {fill(text.more.showing, { shown: n(places.length), total: n(places.length) })}
            </p>
          }
        />
      )}
      {missing.length > 0 && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-tint-mist px-5 py-4">
          <p>{fill(s.gone, { n: n(missing.length) })}</p>
          <Button
            variant="secondary"
            size="md"
            onClick={() => missing.forEach((id) => void saveOrRemove(id, false, text.save))}
          >
            {s.remove}
          </Button>
        </div>
      )}
      {picks.length > 0 && (
        <CompareTray
          places={selected}
          text={s}
          unavailable={text.listing.photoUnavailable}
          href={`${base}/compare?${query}`}
          onRemove={(id) => pick(id, false)}
        />
      )}
    </div>
  );
}
