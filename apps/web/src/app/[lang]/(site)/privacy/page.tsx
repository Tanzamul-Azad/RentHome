import type { Metadata } from 'next';
import { LegalPage } from '@/features/legal/legal-page';
import { getDictionary } from '@/i18n/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return {
    title: t.privacy.metaTitle,
    description: t.privacy.metaDescription,
    alternates: { languages: { bn: '/bn/privacy', en: '/en/privacy' } },
  };
}

export default async function Page() {
  const { locale, t } = await getDictionary();
  return <LegalPage text={t.privacy} ground="mint" locale={locale} />;
}
