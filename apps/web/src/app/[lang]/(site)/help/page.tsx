import type { Metadata } from 'next';
import Link from 'next/link';
import { Building2, Flag, House, Plus, ShieldCheck, Wallet, type LucideIcon } from 'lucide-react';
import { plain } from '@/components/marked';
import { PageHero } from '@/components/page-hero';
import { PageMain } from '@/components/page-main';
import { getDictionary, type Dictionary } from '@/i18n/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return {
    title: t.help.metaTitle,
    description: t.help.lead,
    alternates: { languages: { bn: '/bn/help', en: '/en/help' } },
  };
}

type Topic = keyof Dictionary['help']['topics'];

const topics: { id: Topic; icon: LucideIcon; ground: string }[] = [
  { id: 'renting', icon: House, ground: 'bg-linear-135 from-tint-sky to-tint-mint' },
  { id: 'money', icon: Wallet, ground: 'bg-linear-135 from-tint-warm to-tint-plaster' },
  { id: 'safety', icon: ShieldCheck, ground: 'bg-linear-135 from-tint-mint to-tint-sky' },
  { id: 'listers', icon: Building2, ground: 'bg-linear-135 from-tint-plaster to-tint-warm' },
];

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
        ground="warm"
        title={h.title}
        lead={h.lead}
        art={
          <ul
            aria-hidden="true"
            className="relative mx-auto flex max-w-md flex-col gap-2.5 pb-8 md:gap-3 md:pb-14"
          >
            {h.faq.slice(0, 3).map((item, i) => (
              <li
                key={item.q}
                style={{ ['--i' as string]: i }}
                className="ms-[calc(var(--i)*0.75rem)] flex items-center justify-between gap-3 rounded-md bg-surface px-4 py-3 text-[15px] shadow-float md:ms-[calc(var(--i)*1.5rem)] md:gap-4 md:px-5 md:py-4"
              >
                {item.q}
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-canvas">
                  <Plus className="size-4" strokeWidth={2} />
                </span>
              </li>
            ))}
          </ul>
        }
      >
        <nav aria-label={plain(h.title)}>
          <ul className="flex flex-wrap gap-2">
            {[
              ...topics.map(({ id, icon }) => ({ id, icon, label: h.topics[id] })),
              { id: 'report', icon: Flag, label: h.reportTitle },
            ].map(({ id, icon: Icon, label }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-surface px-4 text-sm shadow-rest transition-transform duration-200 ease-soft hover:-translate-y-0.5"
                >
                  <Icon aria-hidden="true" className="size-4 text-navy" strokeWidth={1.6} />
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </PageHero>

      <div className="mt-12 grid gap-4 md:mt-16 lg:grid-cols-2">
        {topics.map(({ id, icon: Icon, ground }) => (
          <section
            key={id}
            id={id}
            aria-labelledby={`${id}-heading`}
            className={`reveal scroll-mt-24 rounded-lg p-4 sm:p-6 md:p-8 ${ground}`}
          >
            <h2
              id={`${id}-heading`}
              className="flex items-center gap-3 px-1 text-2xl tracking-[-0.02em] sm:px-0"
            >
              <Icon aria-hidden="true" className="size-6 text-navy" strokeWidth={1.5} />
              {h.topics[id]}
            </h2>
            <div className="mt-4 flex flex-col gap-2">
              {h.faq
                .filter((item) => item.topic === id)
                .map((item) => (
                  <details
                    key={item.q}
                    className="group rounded-md bg-surface/80 px-4 open:bg-surface"
                  >
                    <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-[17px] md:gap-6 [&::-webkit-details-marker]:hidden">
                      {item.q}
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-subtle transition-transform duration-200 ease-soft group-open:rotate-45 group-open:bg-navy group-open:text-canvas">
                        <Plus aria-hidden="true" className="size-4" strokeWidth={1.8} />
                      </span>
                    </summary>
                    <p className="max-w-[62ch] pb-5 text-[16px] text-muted">{item.a}</p>
                  </details>
                ))}
            </div>
          </section>
        ))}
      </div>

      <section
        id="report"
        aria-labelledby="report-heading"
        className="reveal mt-4 flex scroll-mt-24 flex-col gap-6 rounded-lg bg-accent p-5 text-canvas sm:p-6 md:flex-row md:items-center md:justify-between md:p-10"
      >
        <div className="flex gap-4">
          <Flag aria-hidden="true" className="mt-1 size-6 shrink-0" strokeWidth={1.5} />
          <div>
            <h2 id="report-heading" className="text-2xl tracking-[-0.02em]">
              {h.reportTitle}
            </h2>
            <p className="mt-2 max-w-[60ch] text-[17px] text-canvas/80">{h.reportBody}</p>
          </div>
        </div>
        <Link
          href={`/${locale}/search`}
          className="inline-flex h-12 shrink-0 items-center self-start rounded-sm bg-canvas px-6 text-[15px] font-medium text-accent md:self-auto"
        >
          {h.reportCta}
        </Link>
      </section>
    </PageMain>
  );
}
