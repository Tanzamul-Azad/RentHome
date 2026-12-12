import { notFound } from 'next/navigation';
import { getDictionary } from '@/i18n/dictionary';
import { WorkspacePage } from '@/features/workspace/workspace-page';

export async function generateMetadata() {
  const { t } = await getDictionary();
  return { title: t.workspace.admin, robots: { index: false, follow: false } };
}

export default function Page() {
  // The actual staff surface belongs to Django (ADR 0005).
  if (process.env.NODE_ENV !== 'development') notFound();
  return <WorkspacePage role="admin" />;
}
