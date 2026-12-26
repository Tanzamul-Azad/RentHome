import type { Metadata } from 'next';
import { PageMain } from '@/components/page-main';
import { AuthFlow } from '@/features/auth/auth-flow';
import { findSignInMethods } from '@/features/auth/data';
import { getDictionary } from '@/i18n/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.auth.joinMetaTitle, robots: { index: false } };
}

/** The same flow as /signin, opening on the sign-up wording for people who are new. */
export default async function SignUpPage() {
  const { locale, t } = await getDictionary();
  return (
    <PageMain>
      <AuthFlow
        brand={t.common.brand}
        locale={locale}
        t={t.auth}
        types={t.search.type}
        methods={findSignInMethods()}
        mode="join"
      />
    </PageMain>
  );
}
