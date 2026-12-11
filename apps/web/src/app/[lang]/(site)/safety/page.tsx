import type { Metadata } from 'next';
import { checkKinds } from '@renthome/contracts';
import { formatNumber, formatShortDate, formatTaka } from '@renthome/i18n/format';
import { EvidenceChip } from '@renthome/ui/evidence-chip';
import { FreshChip } from '@renthome/ui/fresh-chip';
import { CtaBand } from '@/components/cta-band';
import { DhakaStreet } from '@/components/dhaka-street';
import { plain } from '@/components/marked';
import { PageHero } from '@/components/page-hero';
import { PageMain } from '@/components/page-main';
import { getDictionary } from '@/i18n/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return {
    title: t.safetyPage.metaTitle,
    description: t.safetyPage.lead,
    alternates: { languages: { bn: '/bn/safety', en: '/en/safety' } },
  };
}

/** The example card's check dates (fixed, so the page stays static). */
const exampleDates = [3, 4, 4, 5].map((day) => new Date(Date.UTC(2026, 11, day)));

export default async function SafetyPage() {
  const { locale, t } = await getDictionary();
  const s = t.safetyPage;
  const rules = [
    { title: s.freshTitle, body: s.freshBody, ground: 'bg-linear-135 from-tint-mint to-tint-sky' },
    {
      title: s.costTitle,
      body: s.costBody,
      ground: 'bg-linear-135 from-tint-warm to-tint-plaster',
    },
    {
      title: s.privacyTitle,
      body: s.privacyBody,
      ground: 'bg-linear-135 from-tint-sky to-tint-mint',
    },
    {
      title: s.reportTitle,
      body: s.reportBody,
      ground: 'bg-linear-135 from-tint-warm to-accent-soft',
    },
  ];

  return (
    <PageMain>
      <PageHero
        ground="sky"
        title={s.title}
        lead={s.lead}
        art={
          <figure className="mx-auto mb-[-1px] w-full max-w-md rounded-t-lg bg-surface p-3 pb-6 shadow-float">
            <div className="overflow-hidden rounded-md bg-tint-sky">
              <DhakaStreet label={t.art.street} toLet={t.art.toLet} />
            </div>
            <figcaption className="px-2 pt-4">
              <p className="text-[13px] text-muted">{s.demoTitle}</p>
              <p className="mt-1 text-lg">{s.demoPlace}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <FreshChip label={t.about.freshExample} pulse />
                <span className="text-[15px] font-medium tabular-nums">
                  {formatTaka(5800, locale)}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {checkKinds.map((kind, i) => (
                  <EvidenceChip
                    key={kind}
                    label={`${s.names[kind]} · ${formatShortDate(exampleDates[i] ?? new Date(0), locale)}`}
                  />
                ))}
              </div>
            </figcaption>
          </figure>
        }
      />

      <section aria-labelledby="checks-heading" className="mt-16 md:mt-24">
        <h2 id="checks-heading" className="text-[1.75rem] tracking-[-0.02em] md:text-[2.25rem]">
          {s.checksTitle}
        </h2>
        <div className="relative mt-10">
          <span
            aria-hidden="true"
            className="absolute top-12 right-[10%] left-12 hidden h-px bg-navy/30 xl:block"
          />
          <span
            aria-hidden="true"
            className="absolute inset-y-10 left-[41px] w-px bg-navy/30 md:hidden"
          />
          <ol className="relative grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            {checkKinds.map((kind, i) => (
              <li
                key={kind}
                className="reveal relative flex gap-4 rounded-lg border border-line bg-surface p-5 md:flex-col md:p-6"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-navy text-canvas tabular-nums md:size-12 md:text-lg">
                  {formatNumber(i + 1, locale)}
                </span>
                <div className="flex min-w-0 flex-col items-start gap-3 md:items-stretch md:gap-4">
                  <EvidenceChip label={s.names[kind]} />
                  <p className="text-[16px] text-muted">{s[kind]}</p>
                </div>
              </li>
            ))}
            <li className="reveal relative flex items-center gap-4 rounded-lg bg-fresh-bg p-5 text-fresh-ink md:col-span-2 md:p-6 xl:col-span-1 xl:flex-col xl:items-start xl:justify-between">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-fresh-dot text-canvas md:size-12">
                <span aria-hidden="true" className="size-3 rounded-full bg-canvas" />
              </span>
              <p className="text-lg tracking-[-0.01em] md:text-xl">{s.flowLive}</p>
            </li>
          </ol>
        </div>
      </section>

      <div className="mt-16 grid gap-4 md:mt-24 md:grid-cols-2">
        {rules.map((rule) => (
          <section
            key={rule.title}
            className={`reveal rounded-lg p-5 sm:p-6 md:p-10 ${rule.ground}`}
          >
            <h2 className="text-2xl tracking-[-0.02em] md:text-[1.75rem]">{rule.title}</h2>
            <p className="mt-3 max-w-[56ch] text-[17px] text-muted">{rule.body}</p>
          </section>
        ))}
      </div>

      <CtaBand
        title={plain(s.ctaTitle)}
        href={`/${locale}/search`}
        label={s.cta}
        art={<DhakaStreet tone="midnight" label={t.art.street} toLet={t.art.toLet} />}
      />
    </PageMain>
  );
}
