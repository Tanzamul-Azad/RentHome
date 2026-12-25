import { Suspense } from 'react';
import { getDictionary } from '@/i18n/dictionary';
import { readPanel } from '@/lib/panels-server';
import { workspaceData } from '@/features/workspace/workspace-page';
import { DeskData } from './desk-data';

export function DeskPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-canvas" />}>
      <Prepared />
    </Suspense>
  );
}

async function Prepared() {
  const [data, { t }, queue] = await Promise.all([
    workspaceData(),
    getDictionary(),
    readPanel('queue'),
  ]);
  const { cost, facts } = t.detail;
  return (
    <DeskData
      {...data}
      d={t.desk}
      errorPrefix={t.auth.common.errorPrefix}
      queue={queue}
      category={t.listing.category}
      sentBackReason={t.workspace.sentBackReason}
      reportReason={t.help.reportForm.reasons}
      costText={{
        rent: cost.rent,
        service: cost.service,
        utilities: cost.utilities,
        advance: t.list.cost.advance,
      }}
      facts={facts}
      gender={t.listing.gender}
      options={{
        ...t.listing.features,
        ...t.detail.suits,
        ...t.detail.amenities,
        smoke: t.detail.rules.no_smoking,
        guests: t.detail.rules.guests_daytime,
      }}
      occupation={t.auth.about.occupations}
      topics={t.help.write.topics}
      gallery={{
        prevLabel: t.detail.prevPhoto,
        nextLabel: t.detail.nextPhoto,
        unavailable: t.listing.photoUnavailable,
        expandLabel: t.detail.expand,
        allLabel: t.detail.allPhotos,
        closeLabel: t.detail.close,
      }}
    />
  );
}
