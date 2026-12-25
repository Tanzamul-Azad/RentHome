import type { Metadata } from 'next';
import { PageMain } from '@/components/page-main';
import { ConfirmVacancy } from '@/features/confirm/confirm-vacancy';
import { getDictionary } from '@/i18n/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return {
    title: t.confirm.metaTitle,
    robots: { index: false, follow: false },
    referrer: 'no-referrer',
  };
}

export default async function Page() {
  const { locale, t } = await getDictionary();
  return (
    <PageMain>
      <ConfirmVacancy
        locale={locale}
        t={t.confirm}
        words={{ category: t.listing.category, categoryIn: t.listing.categoryIn }}
      />
    </PageMain>
  );
}
