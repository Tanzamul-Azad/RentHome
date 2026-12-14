import type { Metadata } from 'next';
import { DraftResult } from '@/features/list/list-steps';
import { listProps } from '@/features/list/list-props';
import { PageMain } from '@/components/page-main';
import { getDictionary } from '@/i18n/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: `${t.list.done.draft} · ${t.list.metaTitle}`, robots: { index: false } };
}

export default async function ListDonePage() {
  const { locale, t } = await getDictionary();
  return (
    <PageMain>
      <DraftResult locale={locale} t={listProps(locale, t).t} />
    </PageMain>
  );
}
