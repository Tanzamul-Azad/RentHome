import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { checkKinds } from '@renthome/contracts';
import { formatShortDate, formatTaka } from '@renthome/i18n/format';
import { cn } from '@renthome/ui/cn';
import { FreshChip } from '@renthome/ui/fresh-chip';
import { CtaBand } from '@/components/cta-band';
import { PageMain } from '@/components/page-main';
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

/** The example place's check dates (fixed, so the page stays static). */
const exampleDates = [3, 4, 4, 5].map((day) => new Date(Date.UTC(2026, 11, day)));

/** The example place's monthly bill, labelled as an example: amounts in taka. */
const exampleCost = { rent: 4500, service: 500, utilities: 800 };

/** How a place earns its place in search: one example, with each check named and dated. */
export default async function SafetyPage() {
  const { locale, t } = await getDictionary();
  const s = t.safetyPage;
  const receipt = t.about.receipt;
  const total = exampleCost.rent + exampleCost.service + exampleCost.utilities;

  return (
    <PageMain>
      <header className="grid gap-4 pt-10 pb-8 md:pt-16 md:pb-12 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-end lg:gap-12">
        <h1 className="title-reveal text-[2.15rem] leading-[1.1] tracking-[-0.03em] text-balance sm:text-[2.6rem] md:text-[3.6rem] [&:lang(bn)]:leading-[1.25]">
          {s.title}
        </h1>
        <p className="lead-reveal max-w-[52ch] text-[17px] text-muted md:text-lg">{s.lead}</p>
      </header>

      <section
        aria-label={s.checksTitle}
        className="grid overflow-hidden rounded-xl border border-line-strong bg-surface lg:grid-cols-2"
      >
        <div className="relative isolate min-h-72 bg-midnight text-canvas sm:min-h-96">
          <Image
            src="/sample/photo-1787784543094-38d1ad52db3a.avif"
            alt=""
            fill
            preload
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="-z-20 object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-linear-to-t from-midnight/90 to-midnight/0 to-65%"
          />
          <p className="absolute top-4 left-4 rounded-full bg-midnight/80 px-3 py-1 text-[13px] md:top-6 md:left-6">
            {s.demoTitle}
          </p>
          <div className="absolute inset-x-0 bottom-0 p-5 md:p-8">
            <p className="text-2xl tracking-[-0.02em] md:text-[2rem]">{s.demoPlace}</p>
            <p className="mt-1 text-lg tabular-nums">
              {formatTaka(total, locale)} {t.listing.perMonth}
            </p>
          </div>
        </div>
        <ol className="divide-y divide-line">
          {checkKinds.map((kind, i) => (
            <li
              key={kind}
              className="grid gap-x-6 gap-y-1 px-5 py-6 sm:grid-cols-[5.5rem_minmax(0,1fr)] md:px-8 md:py-7"
            >
              <time
                dateTime={exampleDates[i]!.toISOString().slice(0, 10)}
                className="text-lg text-muted tabular-nums sm:pt-0.5"
              >
                {formatShortDate(exampleDates[i]!, locale)}
              </time>
              <div>
                <h2 className="text-xl font-medium tracking-[-0.01em]">{s.names[kind]}</h2>
                <p className="mt-1 max-w-[52ch] text-muted">{s[kind]}</p>
              </div>
            </li>
          ))}
          <li className="bg-tint-mint px-5 py-5 font-medium text-fresh-ink md:px-8">
            {s.flowLive}
          </li>
        </ol>
      </section>

      <div className="mt-2 grid gap-2 md:grid-cols-2">
        <Rule title={s.costTitle} body={s.costBody} className="border border-line bg-surface">
          <dl className="w-full max-w-xs text-[15px]">
            {(['rent', 'service', 'utilities'] as const).map((part) => (
              <div key={part} className="flex justify-between gap-4 py-1">
                <dt className="text-muted">{receipt[part]}</dt>
                <dd className="tabular-nums">{formatTaka(exampleCost[part], locale)}</dd>
              </div>
            ))}
            <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-dashed border-line-strong pt-3">
              <dt>{receipt.total}</dt>
              <dd className="text-2xl font-medium tabular-nums">{formatTaka(total, locale)}</dd>
            </div>
          </dl>
        </Rule>
        <Rule title={s.privacyTitle} body={s.privacyBody} className="bg-tint-sky">
          <dl className="grid w-full max-w-sm gap-2 text-[15px]">
            {[
              [s.privacyShown, s.privacyShownExample],
              [s.privacyHidden, s.privacyHiddenExample],
            ].map(([label, value]) => (
              <div key={label} className="rounded-md bg-surface px-4 py-3">
                <dt className="text-[13px] text-muted">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </Rule>
        <Rule title={s.freshTitle} body={s.freshBody} className="bg-tint-mint">
          <FreshChip label={t.about.freshExample} pulse />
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
