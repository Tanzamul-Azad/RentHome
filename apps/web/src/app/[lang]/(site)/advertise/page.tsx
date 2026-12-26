import type { Metadata } from 'next';
import { PageMain } from '@/components/page-main';
import { PageHero } from '@/components/page-hero';
import { WriteToUs } from '@/features/help/write-to-us';
import { getDictionary } from '@/i18n/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return {
    title: t.advertise.title,
    description: t.advertise.body,
    alternates: { languages: { bn: '/bn/advertise', en: '/en/advertise' } },
  };
}

export default async function AdvertisePage() {
  const { t } = await getDictionary();
  const proposal = t.advertise;
  return (
    <PageMain>
      <PageHero
        ground="navy"
        title={proposal.title}
        lead={proposal.body}
        art={
          <div className="mb-5 text-ink sm:mb-8 lg:mb-12">
            <WriteToUs
              sponsorship
              t={{ ...t.help.write, text: proposal.text, textHint: proposal.hint, send: proposal.send }}
            />
          </div>
        }
      />
    </PageMain>
  );
}
