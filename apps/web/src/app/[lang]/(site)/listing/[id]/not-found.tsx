import Link from 'next/link';
import { PageMain } from '@/components/page-main';
import { getDictionary } from '@/i18n/dictionary';

export default async function ListingNotFound() {
  const { locale, t } = await getDictionary();
  return (
    <PageMain>
      <div className="max-w-xl py-24">
        <h1 className="text-[2rem] leading-tight font-normal tracking-[-0.03em]">
          {t.detail.notFound.title}
        </h1>
        <p className="mt-3 text-muted">{t.detail.notFound.body}</p>
        <Link
          href={`/${locale}/search`}
          className="mt-8 inline-flex h-12 items-center rounded-sm bg-navy px-5 text-[15px] font-medium text-canvas hover:bg-ink"
        >
          {t.detail.notFound.back}
        </Link>
      </div>
    </PageMain>
  );
}
