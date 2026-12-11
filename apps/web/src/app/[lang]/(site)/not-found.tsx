import Link from 'next/link';
import { formatNumber } from '@renthome/i18n/format';
import { DhakaStreet } from '@/components/dhaka-street';
import { PageMain } from '@/components/page-main';
import { getDictionary } from '@/i18n/dictionary';

export default async function SiteNotFound() {
  const { locale, t } = await getDictionary();
  const n = t.notFound;
  return (
    <PageMain>
      <title>{n.metaTitle}</title>
      <section className="relative mt-4 grid items-end gap-8 overflow-hidden rounded-xl bg-linear-135 from-tint-plaster to-tint-warm px-5 pt-9 sm:px-6 md:mt-6 md:pt-12 md:px-12 lg:grid-cols-2 lg:px-16">
        <div aria-hidden="true" className="dots absolute inset-0 opacity-60" />
        <div className="relative pb-6 md:pb-16">
          <p
            aria-hidden="true"
            className="text-[5rem] leading-none sm:text-[6rem] font-light tracking-[-0.05em] text-accent md:text-[9rem]"
          >
            {formatNumber(404, locale).replace(/,/g, '')}
          </p>
          <h1 className="mt-3 text-[1.9rem] leading-tight tracking-[-0.03em] sm:mt-4 sm:text-[2.25rem]">
            {n.title}
          </h1>
          <p className="mt-3 text-lg text-muted">{n.body}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={`/${locale}/search`}
              className="inline-flex h-12 items-center rounded-sm bg-navy px-6 text-[15px] font-medium text-canvas hover:bg-ink"
            >
              {n.search}
            </Link>
            <Link
              href={`/${locale}`}
              className="inline-flex h-12 items-center rounded-sm border border-line-strong bg-surface px-6 text-[15px] font-medium hover:border-ink"
            >
              {n.home}
            </Link>
          </div>
        </div>
        <DhakaStreet label={t.art.street} toLet={t.art.toLet} className="relative" />
      </section>
    </PageMain>
  );
}
