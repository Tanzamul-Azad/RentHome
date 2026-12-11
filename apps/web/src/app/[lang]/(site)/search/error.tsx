'use client';

import { ErrorView } from '@/components/error-view';

export default function SearchError({ retry }: { error: unknown; retry: () => void }) {
  return <ErrorView scope="search" retry={retry} />;
}
