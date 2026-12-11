import type { Metadata } from 'next';
import Link from 'next/link';
import { PageMain } from '@/components/page-main';
import { getDictionary } from '@/i18n/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: `${t.list.done.title} · ${t.list.metaTitle}`, robots: { index: false } };
}

export default async function ListDonePage() {
  const { locale, t } = await getDictionary();
  const done = t.list.done;
  return (
    <PageMain>
      <div className="mx-auto max-w-2xl py-20 md:py-28">
        <h1 className="text-[2.5rem] leading-tight tracking-[-0.03em]">{done.title}</h1>
        <p className="mt-4 text-lg text-muted">{done.body}</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href={`/${locale}/search`}
            className="inline-flex h-12 items-center rounded-sm bg-navy px-6 text-[15px] font-medium text-canvas hover:bg-ink"
          >
            {done.search}
          </Link>
          <Link
            href={`/${locale}`}
            className="inline-flex h-12 items-center rounded-sm border border-line-strong px-6 text-[15px] font-medium hover:border-ink"
          >
            {done.home}
          </Link>
        </div>
      </div>
    </PageMain>
  );
}
