import type { ReactNode } from 'react';
import { Suspense } from 'react';
import { MessagesPage } from '@/features/messages/messages-page';
import { getDictionary } from '@/i18n/dictionary';

export async function generateMetadata() {
  const { t } = await getDictionary();
  return { title: t.messages.metaTitle, robots: { index: false, follow: false } };
}

/** The list stays in place while conversations open beside it, so the layout draws both. */
export default function MessagesLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <MessagesPage />
      {children}
    </Suspense>
  );
}
