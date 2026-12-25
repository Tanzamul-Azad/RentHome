import type { ReactNode } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { CircleHelp, Info } from 'lucide-react';
import {
  areas,
  audienceOf,
  PAGE_SIZE,
  searchQueryToParams,
  type SearchQuery,
  type SearchSummary,
} from '@renthome/contracts';
import { fill, formatNumber, formatTaka, listFormat } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { cn } from '@renthome/ui/cn';
import { readPanel } from '@/lib/panels-server';
import { AlertButton } from '@/features/saved/alert-button';
import { SavedIntents } from '@/features/saved/intents';
import type { Dictionary } from '@/i18n/dictionary';
import { askedSearch } from './asked-search';
import {
  bestFilterToDrop,
  closestPlaces,
  openCount,
  searchListings,
  searchSummary,
  isSample,
} from './data';
import { FilterBar } from './filter-bar';
import { searchHref } from './href';
import { ListingCard } from './listing-card';
import { MapPanel, MobileMap } from './map-panel';
import { OwnSearch } from './own-search';
import { ResultsFooter } from './results-footer';
import { alertQuery, nearLabel, searchSentence } from './search-sentence';
import { mapBlocks } from './map-blocks';
import { SearchLayout } from './search-layout';
import { whyItMatches } from './why-it-matches';
import { WordsSearch } from './words-search';

interface SearchResultsProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  locale: Locale;
  t: Dictionary;
}

export async function SearchResults({ searchParams, locale, t }: SearchResultsProps) {
  await connection();
  const asked = await askedSearch(await searchParams);
  const { query } = asked;
  const now = new Date();
  const [{ listings, total, hidden }, summary] = await Promise.all([
    searchListings(query),
    searchSummary(query),
  ]);
  const drop = bestFilterToDrop(query, summary);
  const closest = total === 0 ? await closestPlaces(query, drop) : [];
  const blocks = mapBlocks(summary, locale, t, query);
  const open = openCount(query, total);
  const lastPage = open - (Math.ceil(open / PAGE_SIZE) - 1) * PAGE_SIZE;
  const alert = { query: alertQuery(query), sentence: searchSentence(query, locale, t) };
  const source = searchQueryToParams(query);
  source.set('from', 'results');
  const listingQuery = `?${source}`;
  const split = await readPanel('map');

  return (
    <SearchLayout
      filters={
        <>
          <WordsSearch locale={locale} asked={asked} t={t.search.words} />
          <FilterBar locale={locale} query={query} total={total} t={t} />
        </>
      }
      map={<MapPanel blocks={blocks} text={t.search.map} />}
      sentence={alert.sentence}
      split={split}
      t={t.panels}
    >
      <SavedIntents t={t.search.save} />
      <OwnSearch locale={locale} t={t.search.own} />
      {total === 0 ? (
        <EmptyState locale={locale} query={query} drop={drop} hidden={hidden} alert={alert} t={t}>
          {closest.length > 0 && (
            <section aria-labelledby="closest-heading" className="mt-10">
              <h2 id="closest-heading" className="text-[1.375rem] font-medium tracking-[-0.02em]">
                {drop
                  ? t.search.empty.closest
                  : fill(t.search.empty.closestIn, { area: areaNames(query, locale) })}
              </h2>
              <ol
                aria-labelledby="closest-heading"
                className="mt-4 grid gap-5 md:grid-cols-2 @min-[66rem]:grid-cols-3"
              >
                {closest.map((listing) => (
                  <li key={listing.id}>
                    <ListingCard
                      source={listingQuery}
                      listing={listing}
                      locale={locale}
                      t={t.listing}
                      results={t.search}
                      now={now}
                      priority={false}
                      why={whyItMatches(listing, query, locale, t.search.why)}
                    />
                  </li>
                ))}
              </ol>
            </section>
          )}
        </EmptyState>
      ) : (
        <>
          <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 pt-1 md:pt-2 lg:flex lg:items-end lg:justify-between lg:gap-6">
            <div className="contents lg:block">
              <h1
                id="results-heading"
                className="title-reveal text-[1.5rem] leading-tight text-balance font-medium tracking-[-0.035em] md:text-[2.5rem]"
              >
                {total === 1
                  ? t.search.headingOne
                  : fill(t.search.headingMany, { n: formatNumber(total, locale) })}
              </h1>
              <p className="row-start-2 mt-1 text-ink/75 max-lg:col-span-2 max-md:text-[14px]">
                {freshnessLine(summary, now, locale, t)}
              </p>
              {listings.some((listing) => isSample(listing.id)) && (
                <p className="row-start-3 mt-3 inline-flex items-center gap-2 text-[13px] text-ink/75 max-lg:col-span-2 max-lg:mt-1 max-md:items-start max-md:gap-1.5 max-md:text-[12px]">
                  <Info
                    aria-hidden="true"
                    className="size-4 shrink-0 max-md:mt-0.5 max-md:size-3.5"
                    strokeWidth={1.5}
                  />
                  {t.search.sample}
                </p>
              )}
            </div>
            <div className="flex items-start gap-2 lg:shrink-0">
              <MobileMap blocks={blocks} text={t.search.map} />
              <AlertButton {...alert} locale={locale} t={t.search.alert} answersRequests compact />
            </div>
          </header>
          <UnknownCosts locale={locale} query={query} hidden={hidden} t={t.search.unknown} />
          <ol
            aria-labelledby="results-heading"
            className="mt-4 grid gap-5 md:mt-6 md:grid-cols-2 @min-[66rem]:grid-flow-dense @min-[66rem]:grid-cols-3"
          >
            {listings.slice(0, open).map((listing, i) => {
              const fresh = open > PAGE_SIZE && i >= open - lastPage;
              const wide = isWide(i, open);
              return (
                <li
                  key={listing.id}
                  id={'result-' + listing.id}
                  data-result-index={i}
                  className={cn(
                    'scroll-mt-24',
                    wide && 'md:col-span-2',
                    fresh && 'animate-rise-in [animation-fill-mode:both]',
                  )}
                  style={
                    fresh
                      ? { animationDelay: `${Math.min(i - (open - lastPage), 5) * 50}ms` }
                      : undefined
                  }
                >
                  <ListingCard
                    source={listingQuery}
                    listing={listing}
                    locale={locale}
                    t={t.listing}
                    results={t.search}
                    now={now}
                    priority={i === 0}
                    wide={wide}
                    why={whyItMatches(listing, query, locale, t.search.why)}
                  />
                </li>
              );
            })}
          </ol>
          <ResultsFooter
            showing={fill(t.search.more.showing, {
              shown: formatNumber(open, locale),
              total: formatNumber(total, locale),
            })}
            more={
              open < total
                ? {
                    label: fill(t.search.more.button, {
                      n: formatNumber(Math.min(PAGE_SIZE, total - open), locale),
                    }),
                    loading: t.search.more.loading,
                    href: searchHref(locale, query, { shown: open + PAGE_SIZE }),
                  }
                : null
            }
            firstNew={open - lastPage}
            added={fill(t.search.more.added, { n: formatNumber(lastPage, locale) })}
            end={<EndOfList locale={locale} query={query} drop={drop} alert={alert} t={t} />}
          />
        </>
      )}
    </SearchLayout>
  );
}

/**
 * One wide card, then three pairs, and again. Size follows the position in the chosen order, never
 * the listing. A last card without a neighbour is wide too, so no row ends half empty.
 */
function isWide(index: number, shown: number): boolean {
  const place = index % 7;
  return place === 0 || (place % 2 === 1 && index === shown - 1);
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
      <p className="mt-4 flex items-start gap-2.5 rounded-md bg-warn-bg px-4 py-3 text-sm text-warn-ink max-md:gap-2 max-md:px-3 max-md:py-2.5 max-md:text-[13px]">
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
    <p className="mt-4 flex items-start gap-2.5 rounded-md bg-warn-bg px-4 py-3 text-sm text-warn-ink max-md:gap-2 max-md:px-3 max-md:py-2.5 max-md:text-[13px]">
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
  drop,
  alert,
  t,
}: {
  locale: Locale;
  query: SearchQuery;
  drop: ReturnType<typeof bestFilterToDrop>;
  alert: AlertProps;
  t: Dictionary;
}) {
  return (
    <div className="rounded-lg bg-tint-sky px-6 py-8 text-center max-md:px-4 max-md:py-6">
      <p className="text-lg max-md:text-[17px]">{t.search.more.end}</p>
      {drop && (
        <p className="mt-2 text-sm text-muted">
          {fill(t.search.empty.relax, {
            filter: filterName(drop.key, query, locale, t),
            n: formatNumber(drop.count, locale),
          })}{' '}
          <Link
            href={searchHref(locale, query, drop.patch)}
            className="py-3 font-medium text-navy underline underline-offset-4"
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

function freshnessLine(summary: SearchSummary, now: Date, locale: Locale, t: Dictionary): string {
  const oldest = summary.oldestConfirmedAt ? Date.parse(summary.oldestConfirmedAt) : now.getTime();
  const days = Math.ceil((now.getTime() - oldest) / 86_400_000);
  return days <= 1
    ? t.search.withinDay
    : fill(t.search.withinDays, { n: formatNumber(days, locale) });
}

const areaNames = (query: SearchQuery, locale: Locale) =>
  listFormat(locale).format(query.area.map((area) => areas[area][locale]));

function filterName(key: string, query: SearchQuery, locale: Locale, t: Dictionary): string {
  if (key === 'type')
    return listFormat(locale).format(query.type.map((type) => t.search.type[type]));
  if (key === 'area') return areaNames(query, locale);
  if (key === 'near' && query.near) return nearLabel(query.near, t);
  if (key === 'max' && query.max)
    return fill(t.search.budget.upTo, { amount: formatTaka(query.max, locale) });
  if (key === 'by') return t.search.availableBy;
  const audience = audienceOf(query);
  if (audience && (key === 'women' || key === 'men')) return t.search.audiences[audience];
  return t.listing.features[key as keyof Dictionary['listing']['features']];
}

function EmptyState({
  locale,
  query,
  drop,
  hidden,
  alert,
  t,
  children,
}: {
  locale: Locale;
  query: SearchQuery;
  drop: ReturnType<typeof bestFilterToDrop>;
  hidden: number;
  alert: AlertProps;
  t: Dictionary;
  /** The closest places, under the message. */
  children: ReactNode;
}) {
  return (
    <>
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
              className="py-3 font-medium text-navy underline underline-offset-4"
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
            href={searchHref(locale, { type: [], area: [], has: [], sort: query.sort })}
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
      {children}
    </>
  );
}
