import type { Metadata } from 'next';
import Image from 'next/image';
import { Check } from 'lucide-react';
import { formatNumber } from '@renthome/i18n/format';
import { PageHero } from '@/components/page-hero';
import { PageMain } from '@/components/page-main';
import { galleryPhotos, unsplash } from '@/features/landing/landing-media';
import { StartButton } from '@/features/list/list-steps';
import { getDictionary } from '@/i18n/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return {
    title: t.list.metaTitle,
    description: t.list.intro.body,
    alternates: { languages: { bn: '/bn/list', en: '/en/list' } },
  };
}

const stepGrounds = [
  'bg-linear-135 from-tint-sky to-tint-mint',
  'bg-linear-135 from-tint-warm to-tint-plaster',
  'bg-linear-135 from-tint-mint to-tint-sky',
];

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
        <span className="text-[13px] text-muted">{intro.draftNote}</span>
      </PageHero>

      <section
        aria-labelledby="steps-heading"
        className="mt-16 grid gap-4 md:mt-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]"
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
        <ol className="grid gap-4">
          {[intro.step1, intro.step2, intro.step3].map((line, i) => (
            <li
              key={line}
              className={`reveal flex items-center gap-4 rounded-lg p-5 sm:gap-5 sm:p-6 md:p-8 ${stepGrounds[i] ?? ''}`}
            >
              <span className="w-8 shrink-0 text-[2.5rem] leading-none font-light text-navy/50 tabular-nums md:w-10 md:text-[3rem]">
                {formatNumber(i + 1, locale)}
              </span>
              <span className="text-lg md:text-xl">{line}</span>
            </li>
          ))}
        </ol>
      </section>

      <ul className="mt-4 grid gap-4 md:grid-cols-3">
        {intro.perks.map((perk) => (
          <li
            key={perk}
            className="reveal flex items-start gap-3 rounded-lg bg-linear-160 from-midnight to-midnight-2 p-5 text-on-midnight sm:p-6"
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-fresh-dot">
              <Check aria-hidden="true" className="size-4 text-canvas" strokeWidth={2.2} />
            </span>
            <span className="text-[17px]">{perk}</span>
          </li>
        ))}
      </ul>
    </PageMain>
  );
}
