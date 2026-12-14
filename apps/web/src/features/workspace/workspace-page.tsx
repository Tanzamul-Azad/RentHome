import { Suspense } from 'react';
import { connection } from 'next/server';
import { ListingDetails } from '@renthome/contracts';
import { DhakaStreet } from '@/components/dhaka-street';
import { SiteHeader } from '@/components/site-header';
import { getDictionary } from '@/i18n/dictionary';
import { serverGet } from '@/lib/server-api';
import { OwnerData } from './owner-data';
import { Reviewer } from './reviewer';
import { toUnit, type UnitText } from './unit';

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
  const unitText: UnitText = {
    categoryIn: t.listing.categoryIn,
    category: t.listing.category,
    photoKind: t.detail.photoKind,
    photoOf: t.detail.photoOf,
    checkNames: t.safetyPage.names,
    from: t.listing.from,
    untitled: t.workspace.untitled,
    unknown: t.detail.cost.unknown,
  };
  // The reviewer queue is still a preview over sample places; owners see their own (owner-data).
  const rows =
    role === 'admin'
      ? (
          await serverGet('/v1/listings/details?ids=s-101,s-105,s-108,s-103,s-104', ListingDetails)
        ).listings.map((item) => toUnit(item, locale, unitText))
      : [];
  return {
    locale,
    rows,
    unitText,
    now: Date.now(),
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
}

async function Preview({ role }: Props) {
  const props = await workspaceData({ role });
  const { t } = await getDictionary();
  return role === 'host' ? (
    <OwnerData {...props} resume={t.list.intro.resume} />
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
