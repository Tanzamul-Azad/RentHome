import type { Metadata } from 'next';
import { categories } from '@renthome/contracts';
import { PageMain } from '@/components/page-main';
import { PersonHero } from '@/components/person-hero';
import { FirstQuestion } from '@/features/list/first-question';
import { PhotoGuide } from '@/features/list/photo-guide';
import { WeeklyReminder } from '@/features/list/weekly-reminder';
import { getDictionary } from '@/i18n/dictionary';
import owner from '@/images/scenes/owner.webp';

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
      <PersonHero title={intro.title} lead={intro.body} scene={owner} note={t.art.person}>
        <FirstQuestion
          locale={locale}
          question={t.list.place.category}
          options={categories.map((value) => ({ value, label: t.search.type[value] }))}
          resume={intro.resume}
        />
        <p className="mt-4 max-w-[46ch] text-[15px] text-canvas/90">{intro.then}</p>
      </PersonHero>
      <PhotoGuide photos={t.list.photos} />
      <WeeklyReminder intro={intro} />
    </PageMain>
  );
}
