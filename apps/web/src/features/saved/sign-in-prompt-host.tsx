'use client';

import { lazy, Suspense } from 'react';
import type { Locale } from '@findspace/i18n/locales';
import type { Dictionary } from '@/i18n/dictionary';
import { usePromptRequest } from './sign-in-prompt';

const SignInPromptDialog = lazy(() => import('./sign-in-prompt-dialog'));

/** Mount once per page that has save or alert buttons. The dialog's code loads on first open. */
export function SignInPromptHost({
  locale,
  t,
}: {
  locale: Locale;
  t: Dictionary['search']['prompt'];
}) {
  const request = usePromptRequest();
  if (!request) return null;
  return (
    <Suspense fallback={null}>
      <SignInPromptDialog locale={locale} t={t} request={request} />
    </Suspense>
  );
}
