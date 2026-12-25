import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import Image from 'next/image';
import { formatTaka } from '@renthome/i18n/format';
import { PageMain } from '@/components/page-main';
import { PersonHero, PlaceScrim } from '@/components/person-hero';
import { areaOptions } from '@/lib/area-options';
import { getDictionary } from '@/i18n/dictionary';
import walk from '@/images/scenes/walk.webp';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return {
    title: t.about.metaTitle,
    description: t.about.lead,
    alternates: { languages: { bn: '/bn/about', en: '/en/about' } },
  };
}

/** An example of how a cost is shown, labelled as such: amounts in taka. */
const exampleCost = { rent: 4500, service: 500, utilities: 800 };

export default async function AboutPage() {
  const { locale, t } = await getDictionary();
  const a = t.about;
  const total = exampleCost.rent + exampleCost.service + exampleCost.utilities;

  return (
    <PageMain>
      <PersonHero title={a.title} lead={a.lead} scene={walk} note={t.art.person} />

      <section className="relative isolate mt-2 grid items-end gap-8 overflow-hidden rounded-xl bg-midnight p-4 text-canvas sm:p-8 md:p-12 lg:min-h-[36rem] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:p-16">
        <Image
          src="/sample/photo-1784886330082-a628b99fae8a.webp"
          fill
          sizes="100vw"
          alt=""
          className="-z-20 object-cover object-center"
        />
        <PlaceScrim />
        <div className="px-1 pt-6 sm:px-0 lg:self-end">
          <h2 className="max-w-[14ch] text-[1.9rem] leading-[1.12] tracking-[-0.025em] md:text-[3rem] [&:lang(bn)]:leading-[1.3]">
            {a.p3}
          </h2>
          <p className="mt-4 max-w-[36ch] text-[17px] md:text-lg">{a.p4}</p>
        </div>
        <div className="w-full max-w-sm rounded-lg bg-surface p-6 text-ink shadow-float md:p-8 lg:justify-self-end">
          <h3 id="receipt-label" className="mb-6 text-xl">
            {a.receipt.label}
          </h3>
          <dl aria-labelledby="receipt-label">
            {(['rent', 'service', 'utilities'] as const).map((part) => (
              <div key={part} className="mt-3 flex justify-between gap-4">
                <dt className="text-muted">{a.receipt[part]}</dt>
                <dd className="tabular-nums">{formatTaka(exampleCost[part], locale)}</dd>
              </div>
            ))}
            <div className="mt-5 flex items-baseline justify-between gap-4 border-t border-dashed border-line-strong pt-4">
              <dt>{a.receipt.total}</dt>
              <dd className="text-3xl font-medium tabular-nums">{formatTaka(total, locale)}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section
        aria-labelledby="behind-heading"
        className="mt-2 rounded-xl bg-tint-sky px-5 py-10 sm:px-6 md:px-12 md:py-16 lg:px-16 lg:py-20"
      >
        <div className="grid gap-5 lg:grid-cols-2 lg:gap-12">
          <h2
            id="behind-heading"
            className="text-[1.9rem] leading-[1.15] tracking-[-0.025em] md:text-[2.75rem]"
          >
            {a.behind.title}
          </h2>
          <div>
            <p className="max-w-[52ch] text-lg text-navy">{a.behind.body}</p>
            <div className="mt-3 flex flex-wrap gap-x-8">
              {(
                [
                  ['safety', t.nav.safety],
                  ['help', a.behind.contact],
                ] as const
              ).map(([href, label]) => (
                <Link
                  key={href}
                  href={`/${locale}/${href}`}
                  className="inline-flex min-h-11 items-center gap-2 text-navy underline underline-offset-4"
                >
                  {label}
                  <ArrowUpRight aria-hidden="true" size={18} />
                </Link>
              ))}
            </div>
          </div>
        </div>
        <ul className="mt-10 grid gap-2 md:mt-14 md:grid-cols-3">
          {a.behind.roles.map((role) => (
            <li key={role.title} className="reveal rounded-lg bg-surface p-5 md:p-7">
              <h3 className="text-2xl tracking-[-0.02em]">{role.title}</h3>
              <p className="mt-3 text-muted">{role.body}</p>
            </li>
          ))}
        </ul>
      </section>
      <section
        aria-labelledby="pilot-heading"
        className="mx-auto my-16 grid max-w-6xl gap-8 lg:my-24 lg:grid-cols-2 lg:gap-20"
      >
        <div>
          <h2 className="text-3xl tracking-tight md:text-4xl" id="pilot-heading">
            {a.pilotTitle}
          </h2>
          <p className="mt-4 max-w-md text-lg text-muted">{a.pilotBody}</p>
          <Link
            className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-full bg-navy px-6 text-canvas hover:bg-ink"
            href={`/${locale}/search`}
          >
            {a.cta}
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <ul
          aria-label={a.areasTitle}
          className="grid grid-cols-2 content-start gap-x-5 border-t border-line-strong sm:gap-x-8"
        >
          {areaOptions(locale).map(({ value, label }) => (
            <li key={value} className="border-b border-line-strong">
              <Link
                className="flex min-h-12 items-center text-lg hover:text-accent"
                href={`/${locale}/search?area=${value}`}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </PageMain>
  );
}
