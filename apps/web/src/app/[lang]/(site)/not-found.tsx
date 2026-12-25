import Link from 'next/link';
import { buttonStyles } from '@renthome/ui/button';
import { PageMain } from '@/components/page-main';
import { PersonHero } from '@/components/person-hero';
import { getDictionary } from '@/i18n/dictionary';
import lost from '@/images/scenes/lost.webp';

export default async function SiteNotFound() {
  const { locale, t } = await getDictionary();
  const n = t.notFound;
  return (
    <PageMain>
      <title>{n.metaTitle}</title>
      <PersonHero title={n.title} lead={n.body} scene={lost} note={t.art.person}>
        <div className="flex flex-wrap gap-3">
          <Link href={`/${locale}/search`} className={buttonStyles({ variant: 'on-dark' })}>
            {n.search}
          </Link>
          <Link href={`/${locale}`} className={buttonStyles({ variant: 'on-photo' })}>
            {n.home}
          </Link>
        </div>
      </PersonHero>
    </PageMain>
  );
}
