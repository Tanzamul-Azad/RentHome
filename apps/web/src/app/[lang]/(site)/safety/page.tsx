import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Suspense, type ReactNode } from 'react';
import { cn } from '@findspace/ui/cn';
import { CtaBand } from '@/components/cta-band';
import { PageMain } from '@/components/page-main';
import {
  Checks,
  ExampleBlock,
  ExampleChecks,
  ExampleFreshness,
} from '@/features/listing/example-checks';
import { ExampleReceipt, ReceiptSkeleton } from '@/features/listing/example-receipt';
import { getDictionary } from '@/i18n/dictionary';
import morning from '@/images/places/morning.webp';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return {
    title: t.safetyPage.metaTitle,
    description: t.safetyPage.lead,
    alternates: { languages: { bn: '/bn/safety', en: '/en/safety' } },
  };
}

/** How a place earns its place in search, told on one that is vacant now. */
export default async function SafetyPage() {
  const { locale, t } = await getDictionary();
  const s = t.safetyPage;

  return (
    <PageMain>
      <header className="grid gap-4 pt-10 pb-8 md:pt-16 md:pb-12 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-end lg:gap-12">
        <h1 className="title-reveal text-[2.15rem] leading-[1.1] tracking-[-0.03em] text-balance sm:text-[2.6rem] md:text-[3.6rem] [&:lang(bn)]:leading-[1.25]">
          {s.title}
        </h1>
        <p className="lead-reveal max-w-[52ch] text-[17px] text-muted md:text-lg">{s.lead}</p>
      </header>

      <Suspense fallback={<Checks locale={locale} t={t} place={null} />}>
        <ExampleChecks locale={locale} t={t} />
      </Suspense>

      <div className="mt-2 grid gap-2 md:grid-cols-2">
        <Rule title={s.costTitle} body={s.costBody} className="border border-line bg-surface">
          <Suspense fallback={<ReceiptSkeleton />}>
            <ExampleReceipt locale={locale} t={t} />
          </Suspense>
        </Rule>
        <Rule title={s.privacyTitle} body={s.privacyBody} className="bg-tint-sky">
          <dl className="grid w-full max-w-sm gap-2 text-[15px]">
            <div className="rounded-md bg-surface px-4 py-3">
              <dt className="text-[13px] text-muted">{s.privacyShown}</dt>
              <dd className="min-h-[1lh] font-medium">
                <Suspense fallback={null}>
                  <ExampleBlock locale={locale} />
                </Suspense>
              </dd>
            </div>
            <div className="rounded-md bg-surface px-4 py-3">
              <dt className="text-[13px] text-muted">{s.privacyHidden}</dt>
              <dd className="font-medium">{s.privacyHiddenExample}</dd>
            </div>
          </dl>
        </Rule>
        <Rule title={s.freshTitle} body={s.freshBody} className="bg-tint-mint">
          <Suspense fallback={null}>
            <ExampleFreshness locale={locale} t={t} />
          </Suspense>
        </Rule>
        <Rule title={s.reportTitle} body={s.reportBody} className="bg-tint-mist">
          <Link
            href={`/${locale}/help#report`}
            className="inline-flex min-h-11 items-center gap-2 font-medium text-accent underline underline-offset-4"
          >
            {t.help.reportTitle}
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </Rule>
      </div>

      <CtaBand title={s.ctaTitle} href={`/${locale}/search`} label={s.cta} place={morning} />
    </PageMain>
  );
}

/** One promise, with the part of a place page that keeps it. */
function Rule({
  title,
  body,
  className,
  children,
}: {
  title: string;
  body: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        'reveal flex flex-col items-start justify-between gap-8 rounded-xl p-5 md:p-8',
        className,
      )}
    >
      <div>
        <h2 className="text-[1.6rem] leading-tight tracking-[-0.02em] md:text-[2rem]">{title}</h2>
        <p className="mt-3 max-w-[48ch] text-[17px] text-muted">{body}</p>
      </div>
      {children}
    </section>
  );
}
