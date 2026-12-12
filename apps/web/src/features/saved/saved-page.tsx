import { Suspense } from 'react';
import { DhakaStreet } from '@/components/dhaka-street';
import { PageMain } from '@/components/page-main';
import { getDictionary } from '@/i18n/dictionary';
import { SavedWorkspace, SavedSkeleton } from './saved-workspace';

export async function SavedPage({ compare }: { compare: boolean }) {
  const { locale, t } = await getDictionary();
  const { saved, listing, search, detail } = t;
  return (
    <PageMain>
      <div className="mx-auto max-w-6xl pt-5 md:pt-10">
        <Suspense fallback={<SavedSkeleton label={saved.loading} />}>
          <SavedWorkspace
            locale={locale}
            compare={compare}
            text={{
              saved,
              listing,
              save: search.save,
              sort: search.sort,
              more: search.more,
              sample: search.sample,
              cost: detail.cost,
              advance: t.list.cost.advance,
              audience: t.list.place.gender,
              any: t.list.place.genderAny,
              facts: detail.facts,
              commute: detail.commute,
              availability: detail.availability,
              included: detail.included,
              checks: detail.checks.title,
              signIn: t.nav.signin,
              find: t.nav.find,
            }}
          >
            <DhakaStreet label={t.art.street} toLet={t.art.toLet} />
          </SavedWorkspace>
        </Suspense>
      </div>
    </PageMain>
  );
}
