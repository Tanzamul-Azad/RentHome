'use client';

import { samplePhoto } from '@/features/listing/sample-photo';
import { ListingPhoto } from '../listing/listing-photo';
import { formatTotal } from '../listing/format-total';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ArrowRight, Check, Columns2, Plus, X } from 'lucide-react';
import { blocks, costOf, PAGE_SIZE, type ListingDetail } from '@renthome/contracts';
import { fill, formatAgo, formatNumber, formatShortDate } from '@renthome/i18n/format';
import { Button, buttonStyles } from '@renthome/ui/button';
import { cn } from '@renthome/ui/cn';
import { FreshChip } from '@renthome/ui/fresh-chip';
import { EvidenceChip } from '@renthome/ui/evidence-chip';
import { ResultsFooter } from '../search/results-footer';
import { SaveButton } from './save-button';
import { saveOrRemove } from './save-actions';
import { ComparePlaces } from './compare-places';
import { useSavedDetails } from './saved-details';
import { SavedSkeleton, type SavedProps } from './saved-workspace';

function savedPlace(listing: ListingDetail, now: Date, { locale, text }: SavedProps) {
  const t = text.listing;
  const cost = costOf(listing);
  const amount = (value: number) => formatTotal(value, cost.monthlyIsPartial, locale, t.from);
  const title = fill(t.categoryIn, {
    category: t.category[listing.category],
    block: blocks[listing.block].name[locale],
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
  const listingHref = (id: string) =>
    `/${locale}/listing/${id}?from=${compare ? 'compare' : 'saved'}${suffix ? '&' + suffix : ''}`;
  if (details.status === 'loading') return <SavedSkeleton label={s.loading} />;
  if (details.status === 'failed') {
    return (
      <div className="rounded-lg bg-tint-sky px-5 py-8 md:px-8">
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
        listingHref={listingHref}
        back={base + (suffix ? `?${suffix}` : '')}
      />
    );
  }
  const more = new URLSearchParams(query);
  more.set('shown', String(limit + PAGE_SIZE));
  const n = (value: number) => formatNumber(value, locale);
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-5 rounded-lg bg-tint-sky px-5 py-6 md:px-8 md:py-8">
        <div>
          <h1 className="title-reveal text-[2rem] leading-tight tracking-tight md:text-[2.75rem]">
            {s.title}
          </h1>
          <p className="mt-2 text-sm text-navy">{text.sample}</p>
        </div>
        <Link
          className={buttonStyles({ variant: 'secondary', size: 'md' })}
          href={`/${locale}/search`}
        >
          <Plus aria-hidden="true" />
          {s.other}
        </Link>
      </header>
      {places.length > 0 && (
        <div className="my-5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[15px]">{places.length === 1 ? s.oneMore : s.choose}</p>
          <label className="flex items-center gap-2 text-sm">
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
        </div>
      )}
      <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {places
          .slice(0, limit)
          .map(({ listing, title, monthly, moveIn, confirmed, cost }, index) => {
            const id = listing.id;
            const picked = picks.includes(id);
            return (
              <li
                key={id}
                data-result-index={index}
                className={cn(
                  'relative flex min-w-0 flex-col rounded-lg border bg-surface p-2 shadow-rest',
                  picked ? 'border-navy ring-1 ring-navy' : 'border-line hover:border-line-strong',
                )}
              >
                <div className="relative aspect-[16/9] overflow-hidden rounded-md bg-subtle">
                  <ListingPhoto
                    src={listing.photoUrl}
                    alt={title}
                    unavailable={text.listing.photoUnavailable}
                    sizes="(min-width: 1024px) 360px, (min-width: 768px) 45vw, 95vw"
                    quality={60}
                    className="object-cover"
                  />
                  <FreshChip label={confirmed} className="absolute top-3 left-3" />
                  <SaveButton
                    id={id}
                    place={title}
                    t={text.save}
                    className="absolute top-2 right-2"
                  />
                </div>
                <div className="flex grow flex-col px-3 pt-4 pb-2">
                  <h2 className="text-lg font-medium">
                    <Link
                      href={listingHref(id)}
                      transitionTypes={['nav-forward']}
                      className="after:absolute after:inset-0 after:rounded-lg"
                    >
                      {title}
                    </Link>
                  </h2>
                  <p className="text-sm text-muted">
                    {fill(text.listing.commute, {
                      min: n(listing.commute.minutes),
                      place: text.listing.places[listing.commute.to],
                    })}
                  </p>
                  <ul className="mt-3 flex grow flex-wrap content-start gap-1">
                    {listing.checks.map((check) => (
                      <li key={check.kind}>
                        <EvidenceChip
                          label={fill(text.listing.checks[check.kind], {
                            date: formatShortDate(new Date(check.at), locale),
                          })}
                        />
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
                    <span className="text-[1.85rem] leading-tight tracking-tight tabular-nums">
                      {monthly}
                    </span>
                    <span className="text-[13px] text-muted">
                      {cost.monthlyIsPartial ? text.listing.perMonthOnly : text.listing.perMonth}
                    </span>
                  </p>
                  <p className="mt-2 flex justify-between gap-2 border-t border-dashed border-line-strong pt-3 text-sm">
                    <span className="text-muted">{text.cost.moveIn}</span>
                    <span className="text-right tabular-nums">{moveIn}</span>
                  </p>
                  {places.length > 1 && (
                    <Button
                      variant={picked ? 'primary' : 'secondary'}
                      size="md"
                      block
                      className="relative mt-4 disabled:pointer-events-auto"
                      aria-pressed={picked}
                      aria-label={`${picked ? s.picked : s.pick} · ${title}`}
                      disabled={!picked && picks.length === 2}
                      onClick={() =>
                        updateQuery({
                          pick: (picked
                            ? picks.filter((value) => value !== id)
                            : [...picks, id]
                          ).join(','),
                        })
                      }
                    >
                      {picked ? (
                        <Check className="motion-check" aria-hidden="true" />
                      ) : (
                        <Columns2 aria-hidden="true" />
                      )}
                      {picked ? s.picked : s.pick}
                    </Button>
                  )}
                </div>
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
        <section className="mt-8 border-t border-line pt-5">
          <h2 className="text-xl">{s.unavailable}</h2>
          {missing.map((id) => (
            <div
              key={id}
              className="flex items-center justify-between gap-3 border-b border-line py-2 text-muted"
            >
              <span className="truncate">{id}</span>
              <Button
                variant="quiet"
                size="md"
                onClick={() => void saveOrRemove(id, false, text.save)}
              >
                {s.remove}
              </Button>
            </div>
          ))}
        </section>
      )}
      {picks.length > 0 && (
        <div className="motion-feedback sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 mx-auto mt-6 flex max-w-xl items-center gap-2 rounded-lg bg-midnight p-2 text-on-midnight shadow-float lg:bottom-5">
          <button
            type="button"
            className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-midnight-2"
            aria-label={s.clear}
            onClick={() => updateQuery({ pick: '' })}
          >
            <X className="size-5" aria-hidden="true" />
          </button>
          <p role="status" className="grow text-sm">
            <span className="motion-count inline-block" key={picks.length}>
              {fill(s.selected, { n: n(picks.length) })}
            </span>
          </p>
          {picks.length === 2 && (
            <Link
              className={buttonStyles({ variant: 'on-dark', size: 'md' })}
              href={`${base}/compare?${query}`}
              transitionTypes={['nav-forward']}
            >
              {s.compare}
              <ArrowRight aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
    </>
  );
}
