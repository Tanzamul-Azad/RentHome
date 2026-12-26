'use client';

import { useState } from 'react';
import type { Alert, AlertFrequency, SessionUser } from '@findspace/contracts';
import { fill } from '@findspace/i18n/format';
import { Button, buttonStyles } from '@findspace/ui/button';
import { CheckRow, ChoiceCards } from '@findspace/ui/choice';
import { Dialog, DialogClose, DialogContent } from '@findspace/ui/dialog';
import { FieldSet } from '@findspace/ui/field';
import { Notice } from '@findspace/ui/notice';
import { toast } from '@findspace/ui/toast';
import { setSessionUser } from '@/features/auth/session';
import { ApiError } from '@/lib/api';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import type { AlertText } from './alert-button';
import { keepAlert } from './alerts-store';
import { createAlert } from './me-api';
import { openSignInPrompt } from './sign-in-prompt';

interface AlertDialogProps {
  user: SessionUser;
  query: string;
  sentence: string;
  at?: string | undefined;
  current: Alert | null;
  t: AlertText;
  onClose: () => void;
  returnFocusTo: () => HTMLElement | null | undefined;
}

/** Turns on (or changes) an alert for this search: how to reach the person, and how often. */
export default function AlertDialog({
  user,
  query,
  sentence,
  at,
  current,
  t,
  onClose,
  returnFocusTo,
}: AlertDialogProps) {
  const [sms, setSms] = useState(current?.channels.sms ?? Boolean(user.phoneMasked));
  const [email, setEmail] = useState(
    current?.channels.email ?? (!user.phoneMasked && Boolean(user.email)),
  );
  const [frequency, setFrequency] = useState<AlertFrequency>(current?.frequency ?? 'instant');
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const key = useIdempotencyKey();

  const noChannel = !sms && !email;

  const submit = async () => {
    setSubmitted(true);
    if (noChannel) return;
    setBusy(true);
    setFailed(false);
    try {
      const alert = await createAlert({ query, channels: { sms, email }, frequency }, key.get());
      keepAlert(alert);
      toast.success(t.done);
      onClose();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setSessionUser(null);
        onClose();
        openSignInPrompt({ reason: 'alert', intent: { alert: '1' }, at });
        return;
      }
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        title={t.title}
        description={t.body}
        closeLabel={t.close}
        returnFocusTo={returnFocusTo}
        actions={
          <>
            <DialogClose className={buttonStyles({ variant: 'secondary', size: 'md' })}>
              {t.close}
            </DialogClose>
            <Button
              size="md"
              loading={busy}
              loadingText={t.submitting}
              onClick={() => void submit()}
            >
              {t.submit}
            </Button>
          </>
        }
      >
        <p className="rounded-md bg-tint-sky px-4 py-3 text-[15px] font-medium">{sentence}</p>

        <FieldSet
          legend={t.channels}
          error={submitted && noChannel ? t.noChannel : null}
          errorPrefix={t.errorPrefix}
          className="mt-5"
        >
          {user.phoneMasked && (
            <CheckRow checked={sms} onChange={setSms} invalid={submitted && noChannel}>
              {fill(t.sms, { phone: user.phoneMasked })}
            </CheckRow>
          )}
          {user.email && (
            <CheckRow checked={email} onChange={setEmail} invalid={submitted && noChannel}>
              {fill(t.email, { email: user.email })}
            </CheckRow>
          )}
        </FieldSet>

        <FieldSet legend={t.frequency} errorPrefix={t.errorPrefix} className="mt-5">
          <ChoiceCards
            name="alert-frequency"
            columns={1}
            value={frequency}
            onChange={setFrequency}
            options={[
              { value: 'instant', label: t.instant, description: t.instantHint },
              { value: 'daily', label: t.daily, description: t.dailyHint },
            ]}
          />
        </FieldSet>

        {failed && (
          <Notice tone="danger" live className="mt-5">
            {t.failed}
          </Notice>
        )}
      </DialogContent>
    </Dialog>
  );
}
