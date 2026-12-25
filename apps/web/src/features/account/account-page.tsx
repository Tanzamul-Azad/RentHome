import { Suspense } from 'react';
import { PageMain } from '@/components/page-main';
import { getDictionary } from '@/i18n/dictionary';
import { AccountSkeleton, AccountWorkspace } from './account-workspace';

export async function AccountPage() {
  const { locale, t } = await getDictionary();
  const { account, auth, listing, search, nav } = t;
  return (
    <PageMain>
      <Suspense fallback={<AccountSkeleton label={account.loading} />}>
        <AccountWorkspace
          locale={locale}
          text={{
            account,
            about: auth.about,
            looking: auth.looking,
            common: auth.common,
            types: search.type,
            sentence: {
              search: {
                alert: search.alert,
                byDate: search.byDate,
                near: search.near,
              },
              listing: { features: listing.features, places: listing.places },
            },
            links: {
              saved: t.saved.title,
              messages: nav.account.messages,
              host: nav.account.host,
              finish: nav.account.finish,
              signOut: nav.account.signOut,
              signedOut: nav.account.signedOut,
              signIn: nav.signin,
              privacy: t.privacy.title,
            },
            person: t.art.person,
          }}
        />
      </Suspense>
    </PageMain>
  );
}
