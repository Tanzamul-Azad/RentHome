import Link from 'next/link';
import { Suspense } from 'react';
import { buttonStyles } from '@findspace/ui/button';
import { PageMain } from '@/components/page-main';
import { FreshListings } from '@/features/listing/listing-live';
import { getDictionary } from '@/i18n/dictionary';

/** A place that was rented or taken down: say so, then what is vacant instead. */
export default async function ListingNotFound() {
  const { locale, t } = await getDictionary();
  return (
    <PageMain>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6 pt-12 md:pt-20">
        <div>
          <h1 className="max-w-[16ch] text-[2rem] leading-[1.08] tracking-[-0.035em] text-balance text-ink sm:text-[2.75rem] lg:text-[3.25rem] [&:lang(bn)]:leading-[1.3]">
            {t.detail.notFound.title}
          </h1>
          <p className="mt-4 text-lg text-muted">{t.detail.notFound.body}</p>
        </div>
        <Link href={`/${locale}/search`} className={buttonStyles()}>
          {t.detail.notFound.back}
        </Link>
      </div>
      <Suspense fallback={<div className="min-h-96" />}>
        <FreshListings locale={locale} t={t} />
      </Suspense>
    </PageMain>
  );
}
