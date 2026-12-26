import type { Metadata } from 'next';
import { PageMain } from '@/components/page-main';
import { AuthFlow } from '@/features/auth/auth-flow';
import { findSignInMethods } from '@/features/auth/data';
import { getDictionary } from '@/i18n/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.auth.metaTitle, robots: { index: false } };
}

/**
 * Sign in and sign up in one place: phone, Google or email, then two short sign-up steps. Only the
 * list of ways in is asked per visit; the flow reads its step from the address in the browser.
 */
export default async function SignInPage() {
  const { locale, t } = await getDictionary();
  return (
    <PageMain>
      <AuthFlow
        brand={t.common.brand}
        locale={locale}
        t={t.auth}
        types={t.search.type}
        methods={findSignInMethods()}
      />
    </PageMain>
  );
}
