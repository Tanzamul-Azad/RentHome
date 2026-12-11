import type { Metadata } from 'next';
import { PageMain } from '@/components/page-main';
import { AuthFlow } from '@/features/auth/auth-flow';
import { getDictionary } from '@/i18n/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.auth.metaTitle, robots: { index: false } };
}

/**
 * Sign in and sign up in one place: phone, Google, Facebook or email, then two short sign-up
 * steps. The page is static; the flow reads its step from the address in the browser.
 */
export default async function SignInPage() {
  const { locale, t } = await getDictionary();
  return (
    <PageMain>
      <AuthFlow locale={locale} t={t.auth} types={t.search.type} art={{ street: t.art.street, toLet: t.art.toLet }} />
    </PageMain>
  );
}
