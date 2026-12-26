import { AccountPage } from '@/features/account/account-page';
import { getDictionary } from '@/i18n/dictionary';

export async function generateMetadata() {
  const { t } = await getDictionary();
  return { title: `${t.account.title} · ${t.common.brand}`, robots: { index: false } };
}

export default function Page() {
  return <AccountPage />;
}
