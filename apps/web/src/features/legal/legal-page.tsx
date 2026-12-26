import Link from 'next/link';
import { isPreview } from '@/lib/site';
import { ArrowRight, Check } from 'lucide-react';
import { formatNumber } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { PageHero } from '@/components/page-hero';
import { PageMain } from '@/components/page-main';

export interface LegalText {
  title: string;
  lead: string;
  updated: string;
  note: string;
  shortTitle: string;
  short: string[];
  contentsLabel: string;
  sections: { id: string; title: string; paras?: string[]; points?: string[] }[];
  contactTitle: string;
  contactBody: string;
  contactCta: string;
}

/** The terms and the privacy policy: a short summary, then every section with a contents list. */
export function LegalPage({ text, locale }: { text: LegalText; locale: Locale }) {
  const s = isPreview()
    ? text
    : { ...text, sections: text.sections.filter((section) => section.id !== 'preview') };
  return (
    <PageMain>
      <PageHero
        ground="midnight"
        title={s.title}
        lead={s.lead}
        art={
          <section
            aria-labelledby="legal-short"
            className="mx-auto mb-[-1px] w-full max-w-md rounded-t-lg bg-surface p-5 text-ink pb-7 shadow-float sm:p-6"
          >
            <h2 id="legal-short" className="text-lg font-medium">
              {s.shortTitle}
            </h2>
            <ul className="mt-3 space-y-3">
              {s.short.map((point) => (
                <li key={point} className="flex gap-3 text-[15px] leading-snug">
                  <Check
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-navy"
                    strokeWidth={2}
                  />
                  {point}
                </li>
              ))}
            </ul>
          </section>
        }
      />

      <div className="mx-auto my-12 grid max-w-6xl gap-8 md:my-16 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12">
        <nav aria-labelledby="legal-contents" className="lg:sticky lg:top-24 lg:self-start">
          <h2 id="legal-contents" className="text-sm text-muted">
            {s.contentsLabel}
          </h2>
          <ol className="mt-2 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-1">
            {s.sections.map((section, i) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="flex min-h-11 items-center gap-3 border-b border-line py-2 text-[15px] text-ink hover:text-navy lg:min-h-10"
                >
                  <span className="w-5 shrink-0 text-sm text-muted tabular-nums">
                    {formatNumber(i + 1, locale)}
                  </span>
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <article className="rounded-lg border border-line bg-surface px-5 py-7 shadow-rest sm:px-8 md:px-12 md:py-10">
          <p className="text-sm text-muted">{s.updated}</p>
          <p className="mt-3 rounded-md bg-tint-mist px-4 py-3 text-[15px] text-ink">{s.note}</p>
          {s.sections.map((section, i) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-title`}
              className="mt-8 scroll-mt-24 border-t border-line pt-8"
            >
              <h2
                id={`${section.id}-title`}
                className="flex gap-3 text-xl font-medium tracking-tight md:text-2xl"
              >
                <span className="text-muted tabular-nums">{formatNumber(i + 1, locale)}.</span>
                {section.title}
              </h2>
              <div className="mt-3 max-w-prose space-y-3 text-[17px] text-ink/85">
                {section.paras?.map((para) => (
                  <p key={para}>{para}</p>
                ))}
                {section.points && (
                  <ul className="list-disc space-y-2 pl-5 marker:text-muted">
                    {section.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          ))}
        </article>
      </div>

      <section
        aria-labelledby="legal-contact"
        className="mx-auto mb-4 flex max-w-6xl flex-col gap-4 rounded-lg bg-tint-sky px-5 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-8 md:px-12"
      >
        <div>
          <h2 id="legal-contact" className="text-xl font-medium tracking-tight">
            {s.contactTitle}
          </h2>
          <p className="mt-1 text-muted">{s.contactBody}</p>
        </div>
        <Link
          href={`/${locale}/help#write`}
          className="inline-flex h-12 shrink-0 items-center gap-2 self-start rounded-sm bg-navy px-5 text-[15px] font-medium text-canvas hover:bg-ink sm:self-auto"
        >
          {s.contactCta}
          <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
        </Link>
      </section>
    </PageMain>
  );
}
