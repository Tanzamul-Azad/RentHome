import type { Metadata } from 'next';
import { PageMain } from '@/components/page-main';
import { listProps } from '@/features/list/list-props';
import { CostStep } from '@/features/list/list-steps';
import { getDictionary } from '@/i18n/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: `${t.list.stepNames.cost} · ${t.list.metaTitle}`, robots: { index: false } };
}

export default async function ListCostPage() {
  const { locale, t } = await getDictionary();
  return (
    <PageMain>
      <div className="mx-auto max-w-4xl py-10 md:py-16">
        <CostStep locale={locale} {...listProps(locale, t)} />
      </div>
    </PageMain>
  );
}
