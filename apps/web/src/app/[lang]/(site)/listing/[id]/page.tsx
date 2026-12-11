import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { blocks, costOf } from '@renthome/contracts';
import { fill, formatTaka } from '@renthome/i18n/format';
import { PageMain } from '@/components/page-main';
import { findListingShell, listingIds } from '@/features/listing/data';
import { ListingDetailView } from '@/features/listing/listing-detail';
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
  const values = {
    category: t.listing.category[listing.category],
    block: blocks[listing.block].name[locale],
    amount: formatTaka(costOf(listing).monthly, locale),
  };
  return {
    title: fill(t.detail.metaTitle, values),
    description: fill(t.detail.metaDescription, values),
    alternates: { languages: { bn: `/bn/listing/${id}`, en: `/en/listing/${id}` } },
    openGraph: { images: [{ url: listing.photoUrl }] },
  };
}

export default function ListingPage({ params }: PageProps<'/[lang]/listing/[id]'>) {
  return (
    <PageMain>
      <Suspense fallback={<ListingSkeleton />}>
        <ListingContent params={params} />
      </Suspense>
    </PageMain>
  );
}

/** Reads the URL's id, so it sits inside Suspense; with a prefetching link it still renders before the click. */
async function ListingContent({ params }: Pick<PageProps<'/[lang]/listing/[id]'>, 'params'>) {
  const { id } = await params;
  const { locale, t } = await getDictionary();
  const listing = findListingShell(id);
  if (!listing) notFound();
  const live = { id, locale, t };

  return (
    <ListingDetailView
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
