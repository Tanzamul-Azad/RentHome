import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Image from 'next/image';
import { formatNumber, formatTaka } from '@renthome/i18n/format';
import { EvidenceChip } from '@renthome/ui/evidence-chip';
import { FreshChip } from '@renthome/ui/fresh-chip';
import { CtaBand } from '@/components/cta-band';
import { DhakaStreet } from '@/components/dhaka-street';
import { PageHero } from '@/components/page-hero';
import { PageMain } from '@/components/page-main';
import { galleryPhotos, unsplash } from '@/features/landing/landing-media';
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

      <section aria-labelledby="promise-heading" className="mt-16 md:mt-24">
        <h2 id="promise-heading" className="text-[1.75rem] tracking-[-0.02em] md:text-[2.25rem]">
          {a.principlesTitle}
        </h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-6">
          <PromiseCard
            n={formatNumber(1, locale)}
            text={a.p1}
            className="bg-linear-135 from-tint-mint to-tint-sky md:col-span-3"
          >
            <FreshChip label={a.freshExample} pulse />
          </PromiseCard>
          <PromiseCard
            n={formatNumber(2, locale)}
            text={a.p2}
            className="bg-linear-135 from-tint-sky to-tint-mint md:col-span-3"
          >
            <div className="flex flex-wrap gap-2">
              {Object.values(t.safetyPage.names).map((name) => (
                <EvidenceChip key={name} label={name} />
              ))}
            </div>
          </PromiseCard>
          <PromiseCard
            n={formatNumber(3, locale)}
            text={a.p3}
            className="bg-surface md:col-span-3 lg:col-span-4"
          >
            <dl className="w-full max-w-sm rounded-md border border-line bg-canvas p-4 text-[15px]">
              <p className="text-[13px] text-muted">{a.receipt.label}</p>
              {(['rent', 'service', 'utilities'] as const).map((part) => (
                <div key={part} className="mt-2 flex justify-between gap-4">
                  <dt className="text-muted">{a.receipt[part]}</dt>
                  <dd className="tabular-nums">{formatTaka(exampleCost[part], locale)}</dd>
                </div>
              ))}
              <div className="mt-3 flex justify-between gap-4 border-t border-dashed border-line-strong pt-3 font-medium">
                <dt>{a.receipt.total}</dt>
                <dd className="tabular-nums">{formatTaka(total, locale)}</dd>
              </div>
            </dl>
          </PromiseCard>
          <PromiseCard
            n={formatNumber(4, locale)}
            text={a.p4}
            className="bg-linear-135 from-tint-warm to-accent-soft md:col-span-3 lg:col-span-2"
          >
            <p>
              <span className="block text-[3.5rem] leading-none font-light tracking-[-0.04em] text-accent tabular-nums">
                {formatTaka(0, locale)}
              </span>
              <span className="mt-2 block text-sm text-muted">{a.freeNote}</span>
            </p>
          </PromiseCard>
        </ol>
      </section>

      <section
        aria-labelledby="pilot-heading"
        className="reveal mt-16 grid overflow-hidden rounded-xl bg-linear-135 from-tint-plaster to-tint-warm md:mt-24 lg:grid-cols-2"
      >
        <div className="p-5 sm:p-6 md:p-12">
          <h2 id="pilot-heading" className="text-[1.75rem] tracking-[-0.02em] md:text-[2.25rem]">
            {a.pilotTitle}
          </h2>
          <p className="mt-4 max-w-[52ch] text-[17px] text-muted">{a.pilotBody}</p>
          <ul aria-label={a.areasTitle} className="mt-8 flex flex-wrap gap-3">
            {a.areaNames.map((area, i) => {
              const live = i < 2;
              return (
                <li
                  key={area}
                  className={
                    live
                      ? 'inline-flex items-center gap-2 rounded-full bg-navy py-2 pr-4 pl-3 text-[15px] text-canvas'
                      : 'inline-flex items-center gap-2 rounded-full border border-dashed border-line-strong py-2 pr-4 pl-3 text-[15px]'
                  }
                >
                  <span
                    aria-hidden="true"
                    className={
                      live
                        ? 'size-2 rounded-full bg-fresh-dot'
                        : 'size-2 rounded-full bg-line-strong'
                    }
                  />
                  {area}
                  <span className={live ? 'text-[13px] text-canvas/70' : 'text-[13px] text-muted'}>
                    {live ? a.areasLive : a.areasNext}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="relative min-h-56 sm:min-h-64 lg:min-h-full">
          <Image
            src={unsplash(galleryPhotos[6] ?? '', 1200)}
            alt=""
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
      </section>

      <CtaBand
        title={a.ctaTitle}
        href={`/${locale}/search`}
        label={a.cta}
        art={<DhakaStreet tone="midnight" label={t.art.street} toLet={t.art.toLet} />}
      />
    </PageMain>
  );
}

interface PromiseCardProps {
  n: string;
  text: string;
  className: string;
  children: ReactNode;
}

function PromiseCard({ n, text, className, children }: PromiseCardProps) {
  return (
    <li
      className={`reveal flex flex-col justify-between gap-6 rounded-lg border border-line/60 p-5 sm:p-6 md:min-h-64 md:gap-8 md:p-8 ${className}`}
    >
      <div className="flex gap-4">
        <span className="text-[2.25rem] leading-none font-light text-navy/40 tabular-nums md:text-[2.5rem]">
          {n}
        </span>
        <p className="max-w-[28ch] pt-1 text-[1.15rem] tracking-[-0.01em] sm:text-xl md:text-2xl">
          {text}
        </p>
      </div>
      <div>{children}</div>
    </li>
  );
}
