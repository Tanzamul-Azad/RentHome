import Link from 'next/link';
import { connection } from 'next/server';
import { Info } from 'lucide-react';
import {
  blocks,
  costOf,
  parseSearchQuery,
  type ListingCard as Listing,
  type SearchQuery,
} from '@renthome/contracts';
import { fill, formatNumber, formatTaka } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import type { Dictionary } from '@/i18n/dictionary';
import { bestFilterToDrop, findListings, usingSampleData } from './data';
import { FilterBar } from './filter-bar';
import { searchHref } from './href';
import { ListingCard } from './listing-card';
import { MapPanel } from './map-panel';
import type { MapBlock } from './map-types';
import { SearchLayout } from './search-layout';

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

  return (
    <SearchLayout
      filters={<FilterBar locale={locale} query={query} t={t} />}
      map={<MapPanel blocks={mapBlocks(listings, locale, t)} text={t.search.map} />}
    >
      {listings.length === 0 ? (
        <EmptyState locale={locale} query={query} now={now} t={t} />
      ) : (
        <>
          <header className="mb-6">
            <h1
              id="results-heading"
              className="text-[2rem] leading-tight font-normal tracking-[-0.03em] md:text-[2.5rem]"
            >
              {listings.length === 1
                ? t.search.headingOne
                : fill(t.search.headingMany, { n: formatNumber(listings.length, locale) })}
            </h1>
            <p className="mt-1 text-muted">{freshnessLine(listings, now, locale, t)}</p>
            {usingSampleData && (
              <p className="mt-3 inline-flex items-center gap-2 text-[13px] text-muted">
                <Info aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.5} />
                {t.search.sample}
              </p>
            )}
          </header>
          <ol aria-labelledby="results-heading" className="flex flex-col gap-4">
            {listings.map((listing, i) => (
              <li key={listing.id}>
                <ListingCard
                  listing={listing}
                  locale={locale}
                  t={t.listing}
                  now={now}
                  priority={i < 2}
                />
              </li>
            ))}
          </ol>
        </>
      )}
    </SearchLayout>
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
  t,
}: {
  locale: Locale;
  query: SearchQuery;
  now: Date;
  t: Dictionary;
}) {
  const drop = bestFilterToDrop(query, now);
  return (
    <div className="rounded-lg border border-line px-8 py-12">
      <h1 id="results-heading" className="text-2xl font-normal tracking-[-0.02em]">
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
      <Link
        href={searchHref(locale, { has: [], sort: query.sort })}
        className="mt-6 inline-flex h-11 items-center rounded-full bg-ink px-5 text-sm font-medium text-canvas"
      >
        {t.search.empty.clear}
      </Link>
    </div>
  );
}
