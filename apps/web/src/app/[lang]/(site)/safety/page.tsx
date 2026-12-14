import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock3, ReceiptText, LockKeyhole, Flag, ArrowUpRight, Check } from 'lucide-react';
import { checkKinds } from '@renthome/contracts';
import { formatNumber, formatShortDate, formatTaka } from '@renthome/i18n/format';
import { EvidenceChip } from '@renthome/ui/evidence-chip';
import { FreshChip } from '@renthome/ui/fresh-chip';
import { CtaBand } from '@/components/cta-band';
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
    { title: s.freshTitle, body: s.freshBody, icon: Clock3 },
    { title: s.costTitle, body: s.costBody, icon: ReceiptText },
    { title: s.privacyTitle, body: s.privacyBody, icon: LockKeyhole },
    { title: s.reportTitle, body: s.reportBody, icon: Flag },
  ];

  return (
    <PageMain>
      <PageHero
        ground="sky"
        title={s.title}
        lead={s.lead}
        art={
          <figure className="mx-auto mb-[-1px] w-full max-w-md rounded-t-lg bg-surface p-3 pb-6 shadow-float">
            <figcaption className="px-2 pt-2">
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

      <section
        aria-labelledby="checks-heading"
        className="mx-auto my-16 grid max-w-6xl gap-9 lg:my-24 lg:grid-cols-[2fr_3fr] lg:gap-16"
      >
        <div>
          <h2 id="checks-heading" className="text-3xl tracking-tight md:text-5xl">
            {s.checksTitle}
          </h2>
          <p className="mt-4 max-w-xs text-muted">{s.timeline}</p>
        </div>
        <ol className="relative">
          {checkKinds.map((kind, i) => (
            <li
              key={kind}
              className="reveal relative flex gap-5 pb-9 before:absolute before:inset-y-0 before:left-5 before:border-l before:border-line-strong sm:gap-7"
            >
              <span className="relative grid size-10 shrink-0 place-items-center rounded-full border border-line-strong bg-canvas text-navy tabular-nums">
                {formatNumber(i + 1, locale)}
              </span>
              <div className="flex-1">
                <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-3">
                  <h3 className="text-xl font-medium tracking-tight">{s.names[kind]}</h3>
                  <time dateTime={exampleDates[i]?.toISOString()} className="text-sm text-muted">
                    {formatShortDate(exampleDates[i]!, locale)}
                  </time>
                </div>
                <p className="mt-1 max-w-prose text-muted">{s[kind]}</p>
              </div>
            </li>
          ))}
          <li className="flex items-center gap-5 text-lg text-fresh-ink sm:gap-7">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-fresh-bg">
              <Check aria-hidden="true" size={22} />
            </span>
            {s.flowLive}
          </li>
        </ol>
      </section>
      <div className="mx-auto max-w-6xl divide-y divide-line-strong border-y border-line-strong">
        {rules.map(({ title, body, icon: Icon }) => (
          <section key={title} className="reveal grid gap-3 py-7 lg:grid-cols-[2fr_3fr] lg:gap-16">
            <h2 className="flex items-start gap-4 text-2xl tracking-tight">
              <Icon className="mt-1 shrink-0 text-navy" strokeWidth={1.5} aria-hidden="true" />
              {title}
            </h2>
            <div className="max-w-prose text-[17px] text-muted">
              <p>{body}</p>
              {Icon === Flag && (
                <Link
                  href={`/${locale}/help#report`}
                  className="mt-2 inline-flex min-h-11 items-center gap-2 text-accent underline underline-offset-4"
                >
                  {t.help.reportTitle}
                  <ArrowUpRight size={18} aria-hidden="true" />
                </Link>
              )}
            </div>
          </section>
        ))}
      </div>
      <CtaBand
        title={s.ctaTitle}
        href={`/${locale}/search`}
        label={s.cta}
        art={
          // eslint-disable-next-line @next/next/no-img-element -- decorative, already sized for this crop
          <img
            src="/landing/dhaka-sunset-1280.webp"
            alt=""
            loading="lazy"
            decoding="async"
            width={1280}
            height={720}
            className="aspect-[16/10] w-full rounded-lg object-cover"
          />
        }
      />
    </PageMain>
  );
}
