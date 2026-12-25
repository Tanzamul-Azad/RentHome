import { getDictionary } from '@/i18n/dictionary';
import { DeskPage } from '@/features/desk/desk-page';

export async function generateMetadata() {
  const { t } = await getDictionary();
  return { title: t.desk.title, robots: { index: false, follow: false } };
}

export default function Page() {
  return <DeskPage />;
}
