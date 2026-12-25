import { Suspense } from 'react';
import { PageMain } from '@/components/page-main';
import { getDictionary } from '@/i18n/dictionary';
import { SavedWorkspace, SavedSkeleton } from './saved-workspace';

export async function SavedPage({ compare }: { compare: boolean }) {
  const { locale, t } = await getDictionary();
  const { saved, listing, search, detail } = t;
  return (
    <PageMain>
      <Suspense fallback={<SavedSkeleton label={saved.loading} />}>
        <SavedWorkspace
          locale={locale}
          compare={compare}
          text={{
            saved,
            listing,
            save: search.save,
            why: search.why,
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
            person: t.art.person,
          }}
        />
      </Suspense>
    </PageMain>
  );
}
