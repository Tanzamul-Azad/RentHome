'use client';

import { ErrorView } from '@/components/error-view';

export default function SiteError({ retry }: { error: unknown; retry: () => void }) {
  return <ErrorView scope="page" retry={retry} />;
}
