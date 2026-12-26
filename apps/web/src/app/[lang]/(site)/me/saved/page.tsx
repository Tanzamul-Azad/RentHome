import { SavedPage } from '@/features/saved/saved-page';
import { getDictionary } from '@/i18n/dictionary';

export async function generateMetadata() {
  const { t } = await getDictionary();
  return { title: `${t.saved.title} · ${t.common.brand}`, robots: { index: false } };
}

export default function Page() {
  return <SavedPage compare={false} />;
}
