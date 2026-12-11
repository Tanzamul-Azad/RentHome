import Link from 'next/link';
import { connection } from 'next/server';
import { CircleHelp, Info } from 'lucide-react';
import {
  blocks,
  costOf,
  PAGE_SIZE,
  parseSearchQuery,
  type ListingCard as Listing,
  type SearchQuery,
} from '@renthome/contracts';
import { fill, formatNumber, formatTaka } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { AlertButton } from '@/features/saved/alert-button';
import { RememberResults, SavedIntents } from '@/features/saved/intents';
import type { Dictionary } from '@/i18n/dictionary';
import {
  bestFilterToDrop,
  findListings,
  hiddenByUnknown,
  openCount,
  usingSampleData,
} from './data';
import { FilterBar } from './filter-bar';
import { searchHref } from './href';
import { ListingCard } from './listing-card';
import { MapPanel } from './map-panel';
import { ResultsFooter } from './results-footer';
import { alertQuery, searchSentence } from './search-sentence';
import type { MapBlock } from './map-types';
import { SearchLayout } from './search-layout';
import { whyItMatches } from './why-it-matches';

interface SearchResultsProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  locale: Locale;
  t: Dictionary;
}

export async function SearchResults({ searchParams, locale, t }: SearchResultsProps) {
  const query = parseSearchQuery(await searchParams);
  await connection();
  const now = new Date();
  const listings = findListings(query, now);
  const hidden = hiddenByUnknown(query, now);
  const open = openCount(query, listings.length);
  const lastPage = open - (Math.ceil(open / PAGE_SIZE) - 1) * PAGE_SIZE;
  const alert = { query: alertQuery(query), sentence: searchSentence(query, locale, t) };

  return (
    <SearchLayout
      filters={<FilterBar locale={locale} query={query} t={t} />}
      map={<MapPanel blocks={mapBlocks(listings, locale, t)} text={t.search.map} />}
    >
      <RememberResults href={searchHref(locale, query, { shown: query.shown })} />
      <SavedIntents t={t.search.save} />
      {listings.length === 0 ? (
        <EmptyState locale={locale} query={query} now={now} hidden={hidden} alert={alert} t={t} />
      ) : (
        <>
          <header className="mb-4 rounded-lg bg-linear-135 from-tint-sky to-tint-mint px-5 py-6 max-md:mb-3 max-md:p-4 md:px-7">
            <h1
              id="results-heading"
              className="text-[2rem] leading-tight font-normal tracking-[-0.03em] max-md:text-[1.625rem] md:text-[2.5rem]"
            >
              {listings.length === 1
                ? t.search.headingOne
                : fill(t.search.headingMany, { n: formatNumber(listings.length, locale) })}
            </h1>
            <p className="mt-1 text-ink/75 max-md:text-[14px]">
              {freshnessLine(listings, now, locale, t)}
            </p>
            {usingSampleData && (
              <p className="mt-3 inline-flex items-center gap-2 text-[13px] text-ink/75 max-md:mt-2 max-md:items-start max-md:gap-1.5 max-md:text-[12px]">
                <Info
                  aria-hidden="true"
                  className="size-4 shrink-0 max-md:mt-0.5 max-md:size-3.5"
                  strokeWidth={1.5}
                />
                {t.search.sample}
              </p>
            )}
            <AlertButton
              {...alert}
              locale={locale}
              t={t.search.alert}
              answersRequests
              className="mt-5 max-md:mt-3"
            />
          </header>
          <UnknownCosts locale={locale} query={query} hidden={hidden} t={t.search.unknown} />
          <ol
            aria-labelledby="results-heading"
            className="mt-6 flex flex-col gap-4 max-md:mt-4 max-md:gap-3"
          >
            {listings.slice(0, open).map((listing, i) => {
              const fresh = open > PAGE_SIZE && i >= open - lastPage;
              return (
                <li
                  key={listing.id}
                  data-result-index={i}
                  className={fresh ? 'animate-rise-in [animation-fill-mode:both]' : undefined}
                  style={
                    fresh
                      ? { animationDelay: `${Math.min(i - (open - lastPage), 5) * 50}ms` }
                      : undefined
                  }
                >
                  <ListingCard
                    listing={listing}
                    locale={locale}
                    t={t.listing}
                    results={t.search}
                    now={now}
                    priority={i === 0}
                    why={whyItMatches(listing, query, locale, t.search.why)}
                  />
                </li>
              );
            })}
          </ol>
          <ResultsFooter
            showing={fill(t.search.more.showing, {
              shown: formatNumber(open, locale),
              total: formatNumber(listings.length, locale),
            })}
            more={
              open < listings.length
                ? {
                    label: fill(t.search.more.button, {
                      n: formatNumber(Math.min(PAGE_SIZE, listings.length - open), locale),
                    }),
                    loading: t.search.more.loading,
                    href: searchHref(locale, query, { shown: open + PAGE_SIZE }),
                  }
                : null
            }
            firstNew={open - lastPage}
            added={fill(t.search.more.added, { n: formatNumber(lastPage, locale) })}
            end={<EndOfList locale={locale} query={query} now={now} alert={alert} t={t} />}
          />
        </>
      )}
    </SearchLayout>
  );
}

interface AlertProps {
  query: string;
  sentence: string;
}

/** Places left out because a monthly cost is unknown, and the way to see them (§10.1). */
function UnknownCosts({
  locale,
  query,
  hidden,
  t,
}: {
  locale: Locale;
  query: SearchQuery;
  hidden: number;
  t: Dictionary['search']['unknown'];
}) {
  if (query.unknown && query.max) {
    return (
      <p className="flex items-start gap-2.5 rounded-md bg-warn-bg px-4 py-3 text-sm text-warn-ink max-md:gap-2 max-md:px-3 max-md:py-2.5 max-md:text-[13px]">
        <CircleHelp aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
        <span>
          {t.shown}{' '}
          <Link
            href={searchHref(locale, query, { unknown: undefined })}
            className="font-medium underline underline-offset-4"
          >
            {t.hide}
          </Link>
        </span>
      </p>
    );
  }
  if (hidden === 0) return null;
  return (
    <p className="flex items-start gap-2.5 rounded-md bg-warn-bg px-4 py-3 text-sm text-warn-ink max-md:gap-2 max-md:px-3 max-md:py-2.5 max-md:text-[13px]">
      <CircleHelp aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
      <span>
        {hidden === 1 ? t.hiddenOne : fill(t.hiddenMany, { n: formatNumber(hidden, locale) })}{' '}
        <Link
          href={searchHref(locale, query, { unknown: '1' })}
          className="font-medium underline underline-offset-4"
        >
          {t.show}
        </Link>
      </span>
    </p>
  );
}

/** The end of the list: say so, and offer the two ways to see more places. */
function EndOfList({
  locale,
  query,
  now,
  alert,
  t,
}: {
  locale: Locale;
  query: SearchQuery;
  now: Date;
  alert: AlertProps;
  t: Dictionary;
}) {
  const drop = bestFilterToDrop(query, now);
  return (
    <div className="rounded-lg bg-linear-135 from-tint-warm to-tint-plaster px-6 py-8 text-center max-md:px-4 max-md:py-6">
      <p className="text-lg max-md:text-[17px]">{t.search.more.end}</p>
      {drop && (
        <p className="mt-2 text-sm text-muted">
          {fill(t.search.empty.relax, {
            filter: filterName(drop.key, query, locale, t),
            n: formatNumber(drop.count, locale),
          })}{' '}
          <Link
            href={searchHref(locale, query, drop.patch)}
            className="font-medium text-navy underline underline-offset-4"
          >
            {t.search.empty.relaxLink}
          </Link>
        </p>
      )}
      <AlertButton
        {...alert}
        locale={locale}
        t={t.search.alert}
        className="mt-5 flex justify-center"
      />
    </div>
  );
}

function freshnessLine(listings: Listing[], now: Date, locale: Locale, t: Dictionary): string {
  const oldest = Math.min(...listings.map((l) => Date.parse(l.confirmedAt)));
  const days = Math.ceil((now.getTime() - oldest) / 86_400_000);
  return days <= 1
    ? t.search.withinDay
    : fill(t.search.withinDays, { n: formatNumber(days, locale) });
}

function mapBlocks(listings: Listing[], locale: Locale, t: Dictionary): MapBlock[] {
  const byBlock = Map.groupBy(listings, (l) => l.block);
  return [...byBlock].map(([id, items]) => {
    const amount = formatTaka(Math.min(...items.map((l) => costOf(l).monthly)), locale);
    const block = blocks[id];
    const name = block.name[locale];
    return {
      id,
      center: block.center,
      price: amount,
      label:
        items.length === 1
          ? fill(t.search.map.blockOne, { block: name, amount })
          : fill(t.search.map.block, {
              block: name,
              count: formatNumber(items.length, locale),
              amount,
            }),
    };
  });
}

function filterName(key: string, query: SearchQuery, locale: Locale, t: Dictionary): string {
  if (key === 'type' && query.type) return t.search.type[query.type];
  if (key === 'area') return t.search.area.label;
  if (key === 'max' && query.max)
    return fill(t.search.budget.upTo, { amount: formatTaka(query.max, locale) });
  if (key === 'women') return t.search.womenOnly;
  return t.listing.features[key as keyof Dictionary['listing']['features']];
}

function EmptyState({
  locale,
  query,
  now,
  hidden,
  alert,
  t,
}: {
  locale: Locale;
  query: SearchQuery;
  now: Date;
  hidden: number;
  alert: AlertProps;
  t: Dictionary;
}) {
  const drop = bestFilterToDrop(query, now);
  return (
    <div className="rounded-lg border border-line px-8 py-12 max-md:px-5 max-md:py-8">
      <h1
        id="results-heading"
        className="text-2xl font-normal tracking-[-0.02em] max-md:text-[1.375rem]"
      >
        {t.search.empty.title}
      </h1>
      {drop && (
        <p className="mt-3 text-muted">
          {fill(t.search.empty.relax, {
            filter: filterName(drop.key, query, locale, t),
            n: formatNumber(drop.count, locale),
          })}{' '}
          <Link
            href={searchHref(locale, query, drop.patch)}
            className="font-medium text-navy underline underline-offset-4"
          >
            {t.search.empty.relaxLink}
          </Link>
        </p>
      )}
      {hidden > 0 && (
        <div className="mt-5">
          <UnknownCosts locale={locale} query={query} hidden={hidden} t={t.search.unknown} />
        </div>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link
          href={searchHref(locale, { has: [], sort: query.sort })}
          className="inline-flex h-11 items-center justify-center rounded-full bg-ink px-5 text-sm font-medium text-canvas max-md:w-full"
        >
          {t.search.empty.clear}
        </Link>
        <AlertButton
          {...alert}
          locale={locale}
          t={t.search.alert}
          answersRequests
          className="max-md:w-full"
        />
      </div>
    </div>
  );
}
