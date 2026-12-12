import { getDictionary } from '@/i18n/dictionary';
import { WorkspacePage } from '@/features/workspace/workspace-page';

export async function generateMetadata() {
  const { t } = await getDictionary();
  return { title: t.workspace.owner, robots: { index: false, follow: false } };
}

export default function Page() {
  return <WorkspacePage role="host" />;
}
