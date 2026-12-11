'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { Mail } from 'lucide-react';
import type { SignedIn, SocialProvider } from '@renthome/contracts';
import type { Locale } from '@renthome/i18n/locales';
import { Button } from '@renthome/ui/button';
import { Field, normalisePhone, PhoneInput, phoneDigits } from '@renthome/ui/field';
import { TextDivider } from '@renthome/ui/text-divider';
import { toast } from '@renthome/ui/toast';
import { FillNodes } from '@/components/fill-nodes';
import { ApiError, newIdempotencyKey } from '@/lib/api';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { AuthError, lockedUntil, type ShownError } from './auth-error';
import type { AuthText } from './auth-text';
import { FacebookMark, GoogleMark } from './brand-marks';
import type { Pending } from './pending';
import { loadAuthApi } from './steps';

interface StartStepProps {
  t: AuthText;
  locale: Locale;
  /** The page to come back to after a Google or Facebook round trip. */
  callbackUrl: string;
  /** An error carried back from a provider (?error=cancelled&provider=google). */
  initialError: ShownError | null;
  initialProvider: string;
  onCodeSent: (pending: Pending) => void;
  onEmail: () => void;
  onSignedIn: (result: SignedIn) => void;
}

const providerNames: Record<SocialProvider, string> = { google: 'Google', facebook: 'Facebook' };

/** Step 1: a mobile number first (most people), then Google, Facebook or email. */
export function StartStep({
  t,
  locale,
  callbackUrl,
  initialError,
  initialProvider,
  onCodeSent,
  onEmail,
  onSignedIn,
}: StartStepProps) {
  const s = t.start;
  const [phone, setPhone] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState<'phone' | SocialProvider | null>(null);
  const [shown, setShown] = useState<ShownError | null>(initialError);
  const [provider, setProvider] = useState(initialProvider);
  // One key per number, so a retry after a network error never sends two SMS.
  const key = useIdempotencyKey();
  const input = useRef<HTMLInputElement>(null);

  const check = (digits: string) =>
    digits === '' ? s.phoneEmpty : normalisePhone(digits) ? null : s.phoneInvalid;
  const locked = lockedUntil(shown) !== null;

  const submit = async () => {
    setSubmitted(true);
    // A tap made before the page was ready is replayed once it is; the box then holds the
    // number while this render's state may not yet, so the box is the source of truth.
    const digits = phoneDigits(input.current?.value ?? phone);
    if (digits !== phone) setPhone(digits);
    const problem = check(digits);
    setFieldError(problem);
    if (problem) {
      input.current?.focus();
      return;
    }
    setBusy('phone');
    setShown(null);
    try {
      const { requestCode } = await loadAuthApi();
      const sent = await requestCode('sms', digits, key.get());
      toast.success(t.code.sent);
      onCodeSent({ channel: 'sms', to: digits, resendAt: Date.now() + sent.resendIn * 1000 });
    } catch (error) {
      setShown({ error, at: Date.now() });
    } finally {
      setBusy(null);
    }
  };

  const social = async (which: SocialProvider) => {
    setBusy(which);
    setShown(null);
    setProvider(providerNames[which]);
    try {
      const { startSocial } = await loadAuthApi();
      const result = await startSocial(which, callbackUrl, newIdempotencyKey());
      // The real API leaves the page for the provider; only the mock answers here.
      if (result) onSignedIn(result);
      else return;
    } catch (error) {
      setShown({ error, at: Date.now() });
    }
    setBusy(null);
  };

  return (
    <>
      {/* A function action: React holds a submit made before the page is ready and replays it. */}
      <form noValidate action={() => void submit()} className="mt-8">
        <Field
          label={s.phone}
          hint={s.phoneHint}
          error={fieldError}
          errorPrefix={t.common.errorPrefix}
        >
          {(ids) => (
            <PhoneInput
              {...ids}
              ref={input}
              value={phone}
              onValueChange={(digits) => {
                setPhone(digits);
                if (submitted) setFieldError(check(digits));
                if (digits !== phone) {
                  key.reset();
                  // The limit is per number: a different number may be tried at once.
                  if (shown?.error instanceof ApiError && shown.error.code === 'RATE_LIMITED') setShown(null);
                }
              }}
              enterKeyHint="send"
              placeholder="01X XXXX XXXX"
            />
          )}
        </Field>
        <Button
          type="submit"
          block
          className="mt-5"
          loading={busy === 'phone'}
          loadingText={s.sending}
          disabled={locked || (busy !== null && busy !== 'phone')}
        >
          {s.continue}
        </Button>
      </form>

      <AuthError
        shown={shown}
        t={t}
        locale={locale}
        provider={provider}
        onExpire={() => setShown(null)}
      />

      <div className="mt-6">
        <TextDivider>{s.or}</TextDivider>
      </div>

      <div className="mt-5 flex flex-col gap-2.5">
        <Button
          variant="secondary"
          block
          onClick={() => social('google')}
          loading={busy === 'google'}
          loadingText={fillProvider(s.redirecting, 'Google')}
          disabled={busy !== null && busy !== 'google'}
        >
          <GoogleMark />
          {s.google}
        </Button>
        <Button
          variant="secondary"
          block
          onClick={() => social('facebook')}
          loading={busy === 'facebook'}
          loadingText={fillProvider(s.redirecting, 'Facebook')}
          disabled={busy !== null && busy !== 'facebook'}
        >
          <FacebookMark />
          {s.facebook}
        </Button>
        <Button variant="secondary" block onClick={onEmail} disabled={busy !== null}>
          <Mail aria-hidden="true" strokeWidth={1.75} />
          {s.email}
        </Button>
      </div>

      <p className="mt-6 text-[13px] leading-relaxed text-muted">
        <FillNodes
          text={s.terms}
          values={{
            terms: (
              <Link href={`/${locale}/terms`} className="text-ink underline underline-offset-2">
                {s.termsLink}
              </Link>
            ),
            privacy: (
              <Link href={`/${locale}/privacy`} className="text-ink underline underline-offset-2">
                {s.privacyLink}
              </Link>
            ),
          }}
        />
      </p>
    </>
  );
}

const fillProvider = (template: string, provider: string) => template.replace('{provider}', provider);
