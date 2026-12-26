import { Building2, MapPin, Store } from 'lucide-react';
import type { Metadata } from 'next';
import { PageMain } from '@/components/page-main';
import { BrandText } from '@/components/wordmark';
import { AdvertisingForm } from '@/features/help/advertising-form';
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
  const formats = [
    { icon: Store, label: proposal.local },
    { icon: MapPin, label: proposal.guide },
    { icon: Building2, label: proposal.project },
  ];
  const { errorPrefix, sending, offline, failed } = t.help.write;
  return (
    <PageMain>
      <section className="mt-4 grid items-center gap-6 rounded-xl bg-navy p-3 text-on-midnight sm:p-6 md:mt-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,6fr)] lg:gap-10 lg:p-10">
        <div className="px-2 pt-5 sm:p-4">
          <h1 className="text-4xl leading-tight tracking-tight sm:text-5xl xl:text-6xl">
            <BrandText name={t.common.brand} text={proposal.title} inverse />
          </h1>
          <p className="mt-4 max-w-[45ch] text-lg text-on-midnight-muted">{proposal.body}</p>
          <ul className="mt-6 grid gap-4 sm:mt-8">
            {formats.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-3">
                <Icon aria-hidden="true" size={22} className="shrink-0 text-wordmark-sky" />
                {label}
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0 text-ink">
          <AdvertisingForm t={proposal} messages={{ errorPrefix, sending, offline, failed }} />
        </div>
      </section>
    </PageMain>
  );
}
