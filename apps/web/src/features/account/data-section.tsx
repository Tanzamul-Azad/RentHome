'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, buttonStyles } from '@findspace/ui/button';
import { CheckRow } from '@findspace/ui/choice';
import { Dialog, DialogClose, DialogContent, DialogTrigger } from '@findspace/ui/dialog';
import { FieldMessage } from '@findspace/ui/field';
import { toast } from '@findspace/ui/toast';
import { setSessionUser } from '@/features/auth/session';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { deleteAccount } from './account-api';
import type { AccountProps } from './account-workspace';
import { Section } from './section';

/** What we keep, and the way out: deleting the account takes everything with it at once. */
export function DataSection({ locale, text }: AccountProps) {
  const t = text.account.data;
  const router = useRouter();
  const key = useIdempotencyKey();
  const [sure, setSure] = useState(false);
  const [asked, setAsked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const remove = async () => {
    setAsked(true);
    if (!sure) return;
    setBusy(true);
    setFailed(false);
    try {
      await deleteAccount(key.get());
      toast(t.done);
      router.push(`/${locale}`);
      setSessionUser(null);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  return (
    <Section ground="mist" title={t.title}>
      <p className="mt-1 max-w-[56ch] text-[17px] text-muted">{t.body}</p>
      <div className="mt-5 flex flex-wrap gap-3 max-sm:*:w-full">
        <Link href={`/${locale}/privacy`} className={buttonStyles({ variant: 'secondary' })}>
          {text.links.privacy}
        </Link>
        <Dialog
          onOpenChange={() => {
            setSure(false);
            setAsked(false);
            setFailed(false);
          }}
        >
          <DialogTrigger asChild>
            <Button variant="quiet" className="text-accent">
              {t.delete}
            </Button>
          </DialogTrigger>
          <DialogContent
            title={t.question}
            description={t.warning}
            closeLabel={text.common.close}
            actions={
              <>
                <DialogClose asChild>
                  <Button variant="secondary">{t.keep}</Button>
                </DialogClose>
                <Button
                  variant="danger"
                  loading={busy}
                  loadingText={t.deleting}
                  onClick={() => void remove()}
                >
                  {t.delete}
                </Button>
              </>
            }
          >
            <ul className="list-disc space-y-1.5 pl-5 text-[15px] marker:text-muted">
              {t.gone.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="mt-4 border-t border-line pt-2">
              <CheckRow
                checked={sure}
                onChange={setSure}
                invalid={asked && !sure}
                describedBy="delete-sure-msg"
              >
                {t.sure}
              </CheckRow>
              <FieldMessage
                id="delete-sure"
                error={asked && !sure ? t.sureFirst : null}
                errorPrefix={text.common.errorPrefix}
              />
            </div>
            {failed && (
              <p role="alert" className="mt-3 text-accent">
                {t.failed}
              </p>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </Section>
  );
}
