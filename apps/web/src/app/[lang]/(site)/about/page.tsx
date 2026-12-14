import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import Image from 'next/image';
import { formatTaka } from '@renthome/i18n/format';
import { DhakaStreet } from '@/components/dhaka-street';
import { PageHero } from '@/components/page-hero';
import { PageMain } from '@/components/page-main';
import { areas, areaIds } from '@renthome/contracts';
import { getDictionary } from '@/i18n/dictionary';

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
      <PageHero
        ground="midnight"
        title={a.title}
        lead={a.lead}
        art={<DhakaStreet tone="midnight" label={t.art.street} toLet={t.art.toLet} />}
      />

      <section
        aria-labelledby="promise-heading"
        className="mx-auto my-14 grid max-w-6xl gap-9 md:my-24 lg:grid-cols-[2fr_3fr] lg:gap-20"
      >
        <div>
          <h2 id="promise-heading" className="text-3xl tracking-tight md:text-5xl">
            {a.principlesTitle}
          </h2>
          <Link
            href={`/${locale}/safety`}
            className="mt-3 inline-flex min-h-11 items-center gap-2 text-navy underline underline-offset-4"
          >
            {t.nav.safety}
            <ArrowUpRight aria-hidden="true" size={18} />
          </Link>
        </div>
        <div>
          <ul className="divide-y divide-line-strong border-y border-line-strong">
            {[a.p1, a.p2, a.p3, a.p4].map((promise) => (
              <li className="reveal py-5" key={promise}>
                <p className="text-xl leading-snug tracking-tight md:text-2xl">{promise}</p>
              </li>
            ))}
          </ul>
          <p className="mt-5 flex items-center gap-3 text-muted">
            <span className="text-3xl text-accent tabular-nums">{formatTaka(0, locale)}</span>
            {a.freeNote}
          </p>
        </div>
      </section>
      <section className="relative isolate overflow-hidden rounded-lg bg-midnight p-4 sm:p-10 lg:p-16">
        <Image
          src="/sample/photo-1725779333925-1df900a8e1bb.avif"
          fill
          sizes="100vw"
          alt=""
          className="-z-10 object-cover object-center"
        />
        <div className="mt-36 w-full max-w-sm bg-surface p-6 shadow-float sm:mt-0 sm:ml-auto md:p-9">
          <h2 id="receipt-label" className="mb-6 text-xl">
            {a.receipt.label}
          </h2>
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
        className="mx-auto my-16 max-w-6xl rounded-xl border border-line bg-surface p-6 sm:p-10 lg:my-24 lg:p-14"
      >
        <div className="grid gap-6 lg:grid-cols-[2fr_3fr] lg:gap-20">
          <div>
            <h2 id="behind-heading" className="text-3xl tracking-tight md:text-4xl">
              {a.behind.title}
            </h2>
            <p className="mt-4 max-w-md text-lg text-muted">{a.behind.body}</p>
            <Link
              href={`/${locale}/help`}
              className="mt-4 inline-flex min-h-11 items-center gap-2 text-navy underline underline-offset-4"
            >
              {a.behind.contact}
              <ArrowUpRight aria-hidden="true" size={18} />
            </Link>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {a.behind.roles.map((role) => (
              <li key={role.title} className="py-5">
                <h3 className="text-lg font-medium">{role.title}</h3>
                <p className="mt-1 text-muted">{role.body}</p>
              </li>
            ))}
          </ul>
        </div>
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
          className="divide-y divide-line-strong border-y border-line-strong"
        >
          {areaIds.map((id, i) => (
            <li key={id}>
              <Link
                className="group flex min-h-16 items-center gap-4 py-4 text-lg hover:text-accent md:text-2xl"
                href={`/${locale}/search?area=${id}`}
              >
                {areas[id][locale]}
                <span className="ml-auto text-sm text-muted">
                  {i < 2 ? a.areasLive : a.areasNext}
                </span>
                <ArrowUpRight
                  aria-hidden="true"
                  size={20}
                  className="motion-safe:transition-transform group-hover:-translate-y-0.5"
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </PageMain>
  );
}
