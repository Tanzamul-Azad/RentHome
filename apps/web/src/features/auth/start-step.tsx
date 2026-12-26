'use client';

import { use, useEffect, useRef, useState } from 'react';
import { Mail } from 'lucide-react';
import type { SignInMethod } from '@findspace/contracts';
import type { Locale } from '@findspace/i18n/locales';
import { Button, buttonStyles } from '@findspace/ui/button';
import { Field, normalisePhone, PhoneInput, phoneDigits } from '@findspace/ui/field';
import { Notice } from '@findspace/ui/notice';
import { TextDivider } from '@findspace/ui/text-divider';
import { toast } from '@findspace/ui/toast';
import { ApiError, newIdempotencyKey } from '@/lib/api';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { AuthError, lockedUntil, type ShownError } from './auth-error';
import type { AuthText } from './auth-text';
import { TermsLine } from './terms-line';
import { GoogleMark } from './google-mark';
import type { Pending } from './pending';
import { loadAuthApi } from './steps';

interface StartStepProps {
  t: AuthText;
  locale: Locale;
  methods: Promise<SignInMethod[]>;
  /** Where to go afterwards, for the trip through Google; empty for the usual place. */
  next: string;
  /** What Google sent the person back with, if it did not work out. */
  initialError: ShownError | null;
  onCodeSent: (pending: Pending) => void;
  /** The email step's own address, so the link works before this page's script has loaded. */
  emailHref: string;
  onEmail: () => void;
}

/**
 * Step 1: a mobile number first (most people), then Google or email. A way in that this server has
 * not set up is not shown, so a site without an SMS gateway starts with Google and email.
 */
export function StartStep({
  t,
  locale,
  methods,
  next,
  initialError,
  onCodeSent,
  emailHref,
  onEmail,
}: StartStepProps) {
  const s = t.start;
  const ways = use(methods);
  const byPhone = ways.includes('sms');
  const [phone, setPhone] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState<'phone' | 'google' | null>(null);
  const [shown, setShown] = useState<ShownError | null>(initialError);
  // One key per number, so a retry after a network error never sends two SMS.
  const key = useIdempotencyKey();
  const input = useRef<HTMLInputElement>(null);

  // Back from Google's page, the browser may show this one exactly as it was left.
  useEffect(() => {
    const restored = (event: PageTransitionEvent) => event.persisted && setBusy(null);
    window.addEventListener('pageshow', restored);
    return () => window.removeEventListener('pageshow', restored);
  }, []);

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

  const google = async () => {
    setBusy('google');
    setShown(null);
    try {
      const { startGoogle } = await loadAuthApi();
      const { url } = await startGoogle(next, newIdempotencyKey());
      // Still busy: this page stays on screen until Google's has loaded.
      window.location.assign(url);
    } catch (error) {
      setShown({ error, at: Date.now() });
      setBusy(null);
    }
  };

  return (
    <>
      {byPhone && (
        // A function action: React holds a submit made before the page is ready and replays it.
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
                    if (shown?.error instanceof ApiError && shown.error.code === 'RATE_LIMITED')
                      setShown(null);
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
      )}

      <AuthError shown={shown} t={t} locale={locale} onExpire={() => setShown(null)} />

      {ways.length === 0 && (
        <Notice tone="warning" className="mt-8">
          {t.errors.UNAVAILABLE}
        </Notice>
      )}
      {byPhone && ways.length > 1 && (
        <div className="mt-6">
          <TextDivider>{s.or}</TextDivider>
        </div>
      )}

      <div className={byPhone ? 'mt-5 flex flex-col gap-2.5' : 'mt-8 flex flex-col gap-3'}>
        {ways.includes('google') && (
          <Button
            variant="secondary"
            block
            onClick={google}
            loading={busy === 'google'}
            loadingText={s.redirecting}
            disabled={busy === 'phone'}
          >
            <GoogleMark />
            {s.google}
          </Button>
        )}
        {ways.includes('email') && (
          <a
            href={emailHref}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey) return;
              event.preventDefault();
              onEmail();
            }}
            className={buttonStyles({ variant: 'secondary', block: true })}
          >
            <Mail aria-hidden="true" strokeWidth={1.75} />
            {s.email}
          </a>
        )}
      </div>

      <TermsLine t={t} locale={locale} />
    </>
  );
}
