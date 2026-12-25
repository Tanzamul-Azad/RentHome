import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ReportForm } from '@/features/help/report-form';
import { Flag, ArrowDownRight } from 'lucide-react';
import { HelpQuestions } from '@/features/help/questions';
import { WriteToUs } from '@/features/help/write-to-us';
import { PageHero } from '@/components/page-hero';
import { PageMain } from '@/components/page-main';
import { getDictionary } from '@/i18n/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return {
    title: t.help.metaTitle,
    description: t.help.lead,
    alternates: { languages: { bn: '/bn/help', en: '/en/help' } },
  };
}

export default async function HelpPage() {
  const { locale, t } = await getDictionary();
  const h = t.help;
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: h.faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };

  return (
    <PageMain>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c') }}
      />
      <PageHero
        ground="navy"
        title={h.title}
        lead={h.lead}
        art={
          <nav id="help-topics" aria-label={h.browse} className="pb-8 md:pb-12 lg:pb-16">
            <ul className="divide-y divide-on-midnight/20 border-y border-on-midnight/20">
              {Object.entries(h.topics).map(([id, label]) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className="group flex min-h-14 items-center justify-between gap-3 text-lg hover:text-sun focus-visible:outline-canvas"
                  >
                    {label}
                    <ArrowDownRight
                      aria-hidden="true"
                      size={19}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        }
      >
        <a
          href="#report"
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-sun px-5 font-medium text-ink hover:bg-canvas focus-visible:outline-canvas"
        >
          <Flag size={17} aria-hidden="true" />
          {h.reportTitle}
        </a>
        <a
          href="#write"
          className="inline-flex min-h-12 items-center rounded-full border border-on-midnight/40 px-5 hover:border-canvas focus-visible:outline-canvas"
        >
          {h.write.title}
        </a>
      </PageHero>

      <HelpQuestions
        text={{ faq: h.faq, topics: h.topics, search: h.search, clear: h.clear, empty: h.noMatch }}
      />

      <section
        id="report"
        aria-labelledby="report-heading"
        className="mx-auto my-12 grid max-w-6xl scroll-mt-24 items-start gap-8 border-t border-line-strong pt-12 lg:my-20 lg:grid-cols-[2fr_3fr] lg:gap-16"
      >
        <div className="flex gap-4">
          <Flag aria-hidden="true" className="mt-1 size-6 shrink-0 text-accent" strokeWidth={1.5} />
          <div>
            <h2 id="report-heading" className="text-2xl tracking-[-0.02em]">
              {h.reportTitle}
            </h2>
            <p className="mt-2 max-w-[60ch] text-[17px] text-muted">{h.reportBody}</p>
          </div>
        </div>
        <Suspense fallback={<div className="min-h-80 animate-pulse rounded-lg bg-surface" />}>
          <ReportForm locale={locale} text={h.reportForm} submitLabel={h.reportCta} />
        </Suspense>
      </section>

      <section
        id="write"
        aria-labelledby="write-heading"
        className="mb-4 scroll-mt-24 rounded-xl bg-tint-sky px-5 py-8 md:px-12 md:py-14 lg:px-16"
      >
        <div className="mx-auto grid max-w-6xl items-start gap-8 lg:grid-cols-[2fr_3fr] lg:gap-16">
          <div>
            <h2 id="write-heading" className="text-2xl tracking-[-0.02em] md:text-3xl">
              {h.write.title}
            </h2>
            <p className="mt-2 max-w-[46ch] text-[17px] text-muted">{h.write.body}</p>
          </div>
          <WriteToUs t={h.write} />
        </div>
      </section>
    </PageMain>
  );
}
