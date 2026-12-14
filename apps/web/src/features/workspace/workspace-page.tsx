import { Suspense } from 'react';
import { connection } from 'next/server';
import { blocks, checkKinds, costOf, ListingDetails } from '@renthome/contracts';
import { fill, formatNumber, formatShortDate, formatTaka } from '@renthome/i18n/format';
import { DhakaStreet } from '@/components/dhaka-street';
import { SiteHeader } from '@/components/site-header';
import { getDictionary } from '@/i18n/dictionary';
import { formatTotal } from '@/features/listing/format-total';
import { samplePhoto } from '@/features/listing/sample-photo';
import { serverGet } from '@/lib/server-api';
import { Owner } from './owner';
import { Reviewer } from './reviewer';

type Props = { role: 'host' | 'admin' };
export function WorkspacePage(props: Props) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-canvas" />}>
      <Preview {...props} />
    </Suspense>
  );
}

async function workspaceData({ role }: Props) {
  await connection();
  const { locale, t } = await getDictionary();
  const now = new Date();
  // Only pass public evidence and localized display fields across the client boundary.
  // A preview over sample places until owner and reviewer accounts have their own lists.
  const ids = role === 'host' ? 's-108,s-101,s-106,s-105,s-104' : 's-101,s-105,s-108,s-103,s-104';
  const { listings } = await serverGet(`/v1/listings/details?ids=${ids}`, ListingDetails);
  const rows = listings.map((item) => {
    const id = item.id;
    const cost = costOf(item);
    return {
      id,
      name: fill(t.listing.categoryIn, {
        category: t.listing.category[item.category],
        block: blocks[item.block].name[locale],
      }),
      amount: formatTotal(cost.monthly, cost.monthlyIsPartial, locale, t.listing.from),
      monthly: cost.monthly,
      partial: cost.monthlyIsPartial,
      rent: formatTaka(item.rent, locale),
      confirmedAt: item.confirmedAt,
      photos: item.photos.map((p, i) => ({
        url: samplePhoto(p.url),
        alt: t.detail.photoKind[p.kind],
        label: fill(t.detail.photoOf, {
          n: formatNumber(i + 1, locale),
          total: formatNumber(item.photos.length, locale),
        }),
      })),
      checks: checkKinds.map((kind) => {
        const check = item.checks.find((c) => c.kind === kind);
        return {
          kind,
          label: t.safetyPage.names[kind],
          date: check ? formatShortDate(new Date(check.at), locale) : null,
        };
      }),
    };
  });
  const props = {
    locale,
    rows,
    now: now.getTime(),
    t: {
      ...t.workspace,
      ...t.common,
      unavailable: t.listing.photoUnavailable,
      skip: t.nav.skip,
      from: t.listing.from,
    },
    header: <SiteHeader locale={locale} t={t} />,
    skyline: (
      <DhakaStreet label={t.art.street} toLet={t.art.toLet} tone="midnight" className="w-full" />
    ),
  };
  return props;
}

async function Preview({ role }: Props) {
  const props = await workspaceData({ role });
  const { t } = await getDictionary();
  return role === 'host' ? (
    <Owner {...props} resume={t.list.intro.resume} />
  ) : (
    <Reviewer
      {...props}
      rentLabel={t.detail.cost.rent}
      viewer={{
        expand: t.detail.expand,
        close: t.detail.close,
        prev: t.detail.prevPhoto,
        next: t.detail.nextPhoto,
      }}
      reports={{
        's-103': t.help.reportForm.reasons.incorrect,
        's-104': t.help.reportForm.reasons.taken,
      }}
    />
  );
}

export type WorkspaceProps = Awaited<ReturnType<typeof workspaceData>>;
