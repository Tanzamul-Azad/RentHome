'use client';

import Link from 'next/link';
import type { Locale } from '@findspace/i18n/locales';
import { buttonStyles } from '@findspace/ui/button';
import { Dialog, DialogClose, DialogContent } from '@findspace/ui/dialog';
import type { Dictionary } from '@/i18n/dictionary';
import { closeSignInPrompt, signInHref, type PromptRequest } from './sign-in-prompt';

interface SignInPromptDialogProps {
  locale: Locale;
  t: Dictionary['search']['prompt'];
  request: PromptRequest;
}

export default function SignInPromptDialog({ locale, t, request }: SignInPromptDialogProps) {
  const save = request.reason === 'save';
  return (
    <Dialog open onOpenChange={(open) => !open && closeSignInPrompt()}>
      <DialogContent
        title={save ? t.saveTitle : t.alertTitle}
        description={save ? t.saveBody : t.alertBody}
        closeLabel={t.close}
        returnFocusTo={request.opener}
        actions={
          <>
            <DialogClose className={buttonStyles({ variant: 'secondary', size: 'md' })}>
              {t.notNow}
            </DialogClose>
            <Link
              href={signInHref(locale, request.intent, request.at)}
              onClick={closeSignInPrompt}
              className={buttonStyles({ variant: 'primary', size: 'md' })}
            >
              {t.continue}
            </Link>
          </>
        }
      />
    </Dialog>
  );
}
