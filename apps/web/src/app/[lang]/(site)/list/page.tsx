import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Check, ArrowUpRight } from 'lucide-react';
import { formatNumber } from '@renthome/i18n/format';
import { PageHero } from '@/components/page-hero';
import { PageMain } from '@/components/page-main';
import { galleryPhotos, unsplash } from '@/features/landing/landing-media';
import { StartButton } from '@/features/list/start-button';
import { PhotoGuide } from '@/features/list/photo-guide';
import { getDictionary } from '@/i18n/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return {
    title: t.list.metaTitle,
    description: t.list.intro.body,
    alternates: { languages: { bn: '/bn/list', en: '/en/list' } },
  };
}

export default async function ListIntroPage() {
  const { locale, t } = await getDictionary();
  const intro = t.list.intro;

  return (
    <PageMain>
      <PageHero
        ground="mint"
        title={intro.title}
        lead={intro.body}
        art={
          <div
            aria-hidden="true"
            className="mx-auto w-full max-w-[16.5rem] rounded-t-[2.25rem] sm:max-w-[19rem] bg-midnight p-3 pb-0 shadow-float"
          >
            <div className="rounded-t-[1.6rem] bg-surface px-4 pt-5 pb-6 sm:pb-8">
              <div className="mx-auto h-1.5 w-16 rounded-full bg-line" />
              <p className="mt-5 text-center text-[13px] font-medium">{intro.smsFrom}</p>
              <p className="text-center text-[12px] text-muted">{intro.smsWhen}</p>
              <p className="mt-5 max-w-[85%] rounded-2xl rounded-bl-xs bg-subtle px-4 py-3 text-[14px]">
                {intro.weekly}
              </p>
              <p className="mt-3 ml-auto w-fit rounded-2xl rounded-br-xs bg-navy px-4 py-2 text-[15px] text-canvas tabular-nums">
                {intro.smsReply}
              </p>
            </div>
          </div>
        }
      >
        <StartButton locale={locale} start={intro.start} resume={intro.resume} />
        <Link
          href={`/${locale}/host`}
          className="inline-flex min-h-11 items-center gap-2 text-navy underline underline-offset-4"
        >
          {t.nav.account.host}
          <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
        <span className="w-full text-[13px] text-muted">{intro.draftNote}</span>
      </PageHero>

      <section
        aria-labelledby="steps-heading"
        className="mx-auto my-14 grid max-w-6xl gap-8 md:my-24 lg:grid-cols-2 lg:gap-16"
      >
        <div className="reveal relative min-h-56 overflow-hidden rounded-lg sm:min-h-72">
          <Image
            src={unsplash(galleryPhotos[8] ?? '', 1000)}
            alt=""
            fill
            sizes="(min-width: 1024px) 40vw, 100vw"
            className="object-cover"
          />
          <h2
            id="steps-heading"
            className="absolute inset-x-0 bottom-0 bg-linear-to-t from-midnight/85 to-transparent p-5 pt-20 sm:p-6 text-[1.75rem] tracking-[-0.02em] text-on-midnight"
          >
            {intro.steps}
          </h2>
        </div>
        <div>
          <ol className="divide-y divide-line-strong border-y border-line-strong">
            {[intro.step1, intro.step2, intro.step3].map((line, i) => (
              <li key={line} className="reveal flex items-baseline gap-5 py-6 md:gap-8">
                <span className="text-base text-accent tabular-nums">
                  {formatNumber(0, locale)}
                  {formatNumber(i + 1, locale)}
                </span>
                <span className="text-xl leading-snug md:text-2xl">{line}</span>
              </li>
            ))}
          </ol>
          <ul className="mt-6 space-y-3">
            {intro.perks.map((perk) => (
              <li key={perk} className="flex gap-3 text-muted">
                <Check aria-hidden="true" size={18} className="mt-1 shrink-0 text-fresh-ink" />
                {perk}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        id="photo-guide"
        aria-labelledby="photo-heading"
        className="mx-auto my-14 max-w-6xl scroll-mt-24 border-t border-line-strong pt-12 md:my-24"
      >
        <PhotoGuide photos={t.list.photos} />
      </section>
    </PageMain>
  );
}
