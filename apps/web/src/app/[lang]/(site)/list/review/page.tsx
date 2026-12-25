import type { Metadata } from 'next';
import { PageMain } from '@/components/page-main';
import { listProps } from '@/features/list/list-props';
import { ReviewStep } from '@/features/list/review-step';
import { getDictionary } from '@/i18n/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: `${t.list.stepNames.review} · ${t.list.metaTitle}`, robots: { index: false } };
}

export default async function ListReviewPage() {
  const { locale, t } = await getDictionary();
  return (
    <PageMain>
      <div className="mx-auto max-w-[72rem] py-8 md:py-12">
        <ReviewStep locale={locale} {...listProps(locale, t)} />
      </div>
    </PageMain>
  );
}
