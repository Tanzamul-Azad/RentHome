import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { blocks, costOf, parseSearchQuery } from '@renthome/contracts';
import { fill, formatTaka } from '@renthome/i18n/format';
import { PageMain } from '@/components/page-main';
import { findListingShell, listingIds } from '@/features/listing/data';
import { ListingDetailView } from '@/features/listing/listing-detail';
import { ResultsLink } from '@/features/listing/results-link';
import { searchHref } from '@/features/search/href';
import type { Locale } from '@renthome/i18n/locales';
import { SavedIntents } from '@/features/saved/intents';
import type { Dictionary } from '@/i18n/dictionary';
import { ListingSkeleton } from '@/features/listing/listing-skeleton';
import {
  ListingChecks,
  ListingChecksSkeleton,
  ListingStatus,
  ListingStatusSkeleton,
  NearbyListings,
} from '@/features/listing/listing-live';
import { getDictionary } from '@/i18n/dictionary';

export function generateStaticParams() {
  return listingIds().map((id) => ({ id }));
}

export async function generateMetadata({
  params,
}: PageProps<'/[lang]/listing/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const { locale, t } = await getDictionary();
  const listing = findListingShell(id);
  if (!listing) return { title: t.detail.notFound.title };
  const cost = costOf(listing);
  const amount = formatTaka(cost.monthly, locale);
  const values = {
    category: t.listing.category[listing.category],
    block: blocks[listing.block].name[locale],
    amount: cost.monthlyIsPartial ? fill(t.listing.from, { amount }) : amount,
  };
  return {
    title: fill(t.detail.metaTitle, values),
    description: fill(t.detail.metaDescription, values),
    alternates: { languages: { bn: `/bn/listing/${id}`, en: `/en/listing/${id}` } },
    openGraph: { images: [{ url: listing.photoUrl }] },
  };
}

type ListingPageProps = PageProps<'/[lang]/listing/[id]'>;

export default function ListingPage(props: ListingPageProps) {
  return (
    <PageMain>
      <Suspense fallback={<ListingSkeleton />}>
        <ListingContent {...props} />
      </Suspense>
    </PageMain>
  );
}

/** Reads the URL's id, so it sits inside Suspense; with a prefetching link it still renders before the click. */
async function ListingContent({ params, searchParams }: ListingPageProps) {
  const { id } = await params;
  const { locale, t } = await getDictionary();
  const listing = findListingShell(id);
  if (!listing) notFound();
  const live = { id, locale, t };
  const areaLink = (
    <ResultsLink
      key="area"
      href={`/${locale}/search?area=${blocks[listing.block].area}`}
      label={t.detail.searchArea}
    />
  );

  return (
    <ListingDetailView
      resultsLink={
        <Suspense fallback={areaLink}>
          <SourceResults
            searchParams={searchParams}
            locale={locale}
            label={t.detail.back}
            savedLabel={t.saved.title}
            compareLabel={t.saved.compareTitle}
            saveText={t.search.save}
            fallback={areaLink}
          />
        </Suspense>
      }
      listing={listing}
      locale={locale}
      t={t}
      status={
        <Suspense fallback={<ListingStatusSkeleton />}>
          <ListingStatus {...live} />
        </Suspense>
      }
      checks={
        <Suspense fallback={<ListingChecksSkeleton />}>
          <ListingChecks {...live} />
        </Suspense>
      }
      nearby={
        <Suspense>
          <NearbyListings {...live} />
        </Suspense>
      }
    />
  );
}

async function SourceResults({
  searchParams,
  locale,
  label,
  savedLabel,
  compareLabel,
  saveText,
  fallback,
}: {
  searchParams: ListingPageProps['searchParams'];
  locale: Locale;
  label: string;
  savedLabel: string;
  compareLabel: string;
  saveText: Dictionary['search']['save'];
  fallback: React.ReactNode;
}) {
  const raw = await searchParams;
  let link = fallback;
  if (raw.from === 'saved' || raw.from === 'compare') {
    const query = new URLSearchParams();
    if (raw.sort === 'price' || raw.sort === 'fresh') query.set('sort', raw.sort);
    if (typeof raw.shown === 'string' && /^\d+$/.test(raw.shown)) query.set('shown', raw.shown);
    if (typeof raw.pick === 'string' && /^[a-zA-Z0-9_-]+(,[a-zA-Z0-9_-]+)?$/.test(raw.pick))
      query.set('pick', raw.pick);
    const compare = raw.from === 'compare';
    const suffix = query.toString();
    const href = `/${locale}/me/saved${compare ? '/compare' : ''}${suffix ? '?' + suffix : ''}`;
    link = <ResultsLink key={raw.from} href={href} label={compare ? compareLabel : savedLabel} />;
  } else if (raw.from === 'results') {
    const query = parseSearchQuery(raw);
    link = (
      <ResultsLink
        key="results"
        href={searchHref(locale, query, { shown: query.shown })}
        label={label}
      />
    );
  }
  return (
    <>
      {link}
      {typeof raw.save === 'string' && listingIds().includes(raw.save) && (
        <SavedIntents t={saveText} />
      )}
    </>
  );
}
