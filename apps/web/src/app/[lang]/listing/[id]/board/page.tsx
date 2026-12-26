import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { Skeleton } from '@findspace/ui/skeleton';
import { Board } from '@/features/board/board';
import { BoardTools } from '@/features/board/board-tools';
import { findListing } from '@/features/listing/data';
import { getDictionary } from '@/i18n/dictionary';

type BoardPageProps = PageProps<'/[lang]/listing/[id]/board'>;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.board.title, robots: { index: false, follow: false } };
}

export default function BoardPage(props: BoardPageProps) {
  return (
    <main id="main" className="min-h-dvh bg-canvas print:bg-surface">
      <Suspense fallback={<Skeleton className="mx-auto h-dvh max-w-3xl" />}>
        <BoardContent {...props} />
      </Suspense>
    </main>
  );
}

async function BoardContent({ params }: BoardPageProps) {
  await connection();
  const { id } = await params;
  const { locale, t } = await getDictionary();
  const listing = await findListing(id);
  // The place's own page says why it is not here and offers others.
  if (!listing) redirect(`/${locale}/listing/${id}`);
  return (
    <div className="board-page mx-auto grid w-[min(74rem,100%-32px)] items-start gap-6 py-6 md:w-[min(74rem,100%-48px)] lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-12 lg:py-10">
      <BoardTools back={`/${locale}/host`} t={t.board} />
      <Board listing={listing} now={new Date()} />
    </div>
  );
}
