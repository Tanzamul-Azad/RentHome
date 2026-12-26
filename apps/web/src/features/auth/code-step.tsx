'use client';

import { useState, type FormEvent } from 'react';
import { Info } from 'lucide-react';
import type { SignedIn } from '@findspace/contracts';
import { fill, formatDuration, localDigits } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { Button } from '@findspace/ui/button';
import { cn } from '@findspace/ui/cn';
import { Dialog, DialogClose, DialogContent, DialogTrigger } from '@findspace/ui/dialog';
import { FieldMessage } from '@findspace/ui/field';
import { OtpInput } from '@findspace/ui/otp-input';
import { toast } from '@findspace/ui/toast';
import { FillNodes } from '@/components/fill-nodes';
import { ApiError, newIdempotencyKey } from '@/lib/api';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { useCountdown } from '@/lib/use-countdown';
import { requestCode, verifyCode } from './auth-api';
import { AuthError, lockedUntil, type ShownError } from './auth-error';
import type { AuthText } from './auth-text';
import { maskPhone } from './flow';
import type { Pending } from './pending';

interface CodeStepProps {
  t: AuthText;
  locale: Locale;
  pending: Pending;
  onPendingChange: (pending: Pending) => void;
  onChangeTarget: () => void;
  onUseEmail: () => void;
  onSignedIn: (result: SignedIn) => void;
}

/** Step 2: the 6-digit code. It submits itself on the sixth digit, and SMS autofill fills it. */
export function CodeStep({
  t,
  locale,
  pending,
  onPendingChange,
  onChangeTarget,
  onUseEmail,
  onSignedIn,
}: CodeStepProps) {
  const c = t.code;
  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [shown, setShown] = useState<ShownError | null>(null);
  const verifyKey = useIdempotencyKey();
  const resendIn = useCountdown(pending.resendAt);

  const sms = pending.channel === 'sms';
  const target = sms ? localDigits(maskPhone(pending.to), locale) : pending.to;
  const locked = lockedUntil(shown) !== null;
  const expired = shown?.error instanceof ApiError && shown.error.code === 'CODE_EXPIRED';
  const canResend = resendIn === 0 || expired;

  const verify = async (value: string) => {
    if (value.length !== 6 || verifying || locked) return;
    setVerifying(true);
    setShown(null);
    try {
      onSignedIn(await verifyCode(pending.channel, pending.to, value, verifyKey.get()));
    } catch (error) {
      setShown({ error, at: Date.now() });
      setCode('');
      verifyKey.reset();
    } finally {
      setVerifying(false);
    }
  };

  const resend = async () => {
    setResending(true);
    setShown(null);
    try {
      const sent = await requestCode(pending.channel, pending.to, newIdempotencyKey());
      onPendingChange({ ...pending, resendAt: Date.now() + sent.resendIn * 1000 });
      setCode('');
      toast.success(c.resent);
    } catch (error) {
      setShown({ error, at: Date.now() });
    } finally {
      setResending(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void verify(code);
  };

  return (
    <>
      <p className="mt-3 text-muted">
        <FillNodes
          text={sms ? c.sentSms : c.sentEmail}
          values={{
            // A masked number stays on one line; a long email may break anywhere rather than overflow.
            to: (
              <span
                className={cn(
                  'font-medium text-ink tabular-nums',
                  sms ? 'whitespace-nowrap' : 'wrap-anywhere',
                )}
              >
                {target}
              </span>
            ),
          }}
        />{' '}
        <button
          type="button"
          onClick={onChangeTarget}
          className="inline-flex min-h-11 items-center font-medium text-navy underline underline-offset-4"
        >
          {t.common.change}
        </button>
      </p>

      <form noValidate onSubmit={submit} className="mt-6">
        <label htmlFor="signin-code" className="text-[15px] font-medium">
          {c.label}
        </label>
        <div className="mt-2">
          <OtpInput
            id="signin-code"
            label={c.label}
            value={code}
            onChange={setCode}
            onComplete={(value) => void verify(value)}
            invalid={shown !== null}
            disabled={locked}
            autoFocus
            aria-describedby="signin-code-msg"
          />
        </div>
        <FieldMessage id="signin-code" hint={c.neverShare} errorPrefix={t.common.errorPrefix} />

        <AuthError shown={shown} t={t} locale={locale} onExpire={() => setShown(null)} />

        <Button
          type="submit"
          block
          className="mt-6"
          loading={verifying}
          loadingText={c.verifying}
          disabled={locked}
        >
          {c.verify}
        </Button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        {canResend ? (
          <Button variant="quiet" size="md" className="-ml-4" onClick={resend} loading={resending}>
            {c.resend}
          </Button>
        ) : (
          <p className="min-h-11 py-3 text-sm text-muted tabular-nums" aria-live="off">
            {fill(c.resendIn, { time: formatDuration(resendIn ?? 0, locale) })}
          </p>
        )}
        <CodeHelp
          t={t}
          target={target}
          sms={sms}
          onChangeTarget={onChangeTarget}
          onUseEmail={onUseEmail}
        />
      </div>
    </>
  );
}

interface CodeHelpProps {
  t: AuthText;
  target: string;
  sms: boolean;
  onChangeTarget: () => void;
  onUseEmail: () => void;
}

/** "Didn't get the code?": the usual reasons, and the ways out. */
function CodeHelp({ t, target, sms, onChangeTarget, onUseEmail }: CodeHelpProps) {
  const h = t.help;
  const points = [fill(h.checkTo, { to: target }), h.wait, ...(sms ? [h.filters, h.signal] : [])];
  return (
    <Dialog>
      <DialogTrigger className="inline-flex min-h-11 items-center text-sm font-medium text-navy underline underline-offset-4">
        {t.code.help}
      </DialogTrigger>
      <DialogContent
        title={h.title}
        description={h.body}
        closeLabel={t.common.close}
        actions={
          <>
            <DialogClose asChild>
              <Button variant="secondary" onClick={onChangeTarget}>
                {sms ? h.change : t.common.change}
              </Button>
            </DialogClose>
            {sms && (
              <DialogClose asChild>
                <Button onClick={onUseEmail}>{h.useEmail}</Button>
              </DialogClose>
            )}
            {!sms && (
              <DialogClose asChild>
                <Button>{h.ok}</Button>
              </DialogClose>
            )}
          </>
        }
      >
        <ul className="flex flex-col gap-3 text-[15px]">
          {points.map((point) => (
            <li key={point} className="flex gap-3">
              <Info
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-navy"
                strokeWidth={1.5}
              />
              {point}
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
