'use client';

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { SecondStep } from '@findspace/contracts';
import { localDigits } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { Button, buttonStyles } from '@findspace/ui/button';
import { cn } from '@findspace/ui/cn';
import { FieldMessage } from '@findspace/ui/field';
import { OtpInput } from '@findspace/ui/otp-input';
import type { Dictionary } from '@/i18n/dictionary';
import { Gate } from '@/features/workspace/gate';
import { ApiError } from '@/lib/api';
import { qrMatrix, qrPath } from '@/lib/qr';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { fetchSecondStep, onStepNeeded, sendStepCode } from './desk-api';

type Words = Dictionary['desk']['secondStep'];

interface SecondStepGateProps {
  t: Words;
  retry: string;
  errorPrefix: string;
  locale: Locale;
  header: ReactNode;
  children: ReactNode;
}

/** Shows the console once a code from the authenticator app was given, and asks for a new one
    when the API says the last has run out. */
export function SecondStepGate({ children, ...props }: SecondStepGateProps) {
  const [step, setStep] = useState<SecondStep | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(
    () =>
      fetchSecondStep().then(
        (next) => {
          setStep(next);
          setFailed(false);
        },
        () => setFailed(true),
      ),
    [],
  );
  useEffect(() => {
    void load();
    return onStepNeeded(() => void load());
  }, [load]);

  const { t, retry, header } = props;
  if (step?.passed) return children;
  if (step) return <StepForm {...props} step={step} onPassed={setStep} />;
  return (
    <Gate
      header={header}
      loading={failed ? null : t.loading}
      title={t.failed}
      action={<Button onClick={() => void load()}>{retry}</Button>}
    />
  );
}

function StepForm({
  t,
  errorPrefix,
  locale,
  header,
  step,
  onPassed,
}: Omit<SecondStepGateProps, 'children'> & {
  step: SecondStep;
  onPassed: (step: SecondStep) => void;
}) {
  const [code, setCode] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string>();
  const key = useIdempotencyKey();

  const send = async (value: string) => {
    if (value.length !== 6 || sending) return;
    setSending(true);
    setError(undefined);
    try {
      onPassed(await sendStepCode(value, key.get()));
    } catch (problem) {
      const known = problem instanceof ApiError ? problem.code : '';
      const words: Record<string, string> = {
        WRONG_CODE: t.wrong,
        TOO_MANY_ATTEMPTS: t.locked,
      };
      setError(words[known] ?? t.failed);
      setCode('');
      key.reset();
      setSending(false);
    }
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send(code);
  };

  return (
    <div className="min-h-dvh">
      {header}
      <main id="main" className="mx-auto w-full max-w-[1100px] px-4 py-8 sm:px-8 md:py-14">
        <div className="grid overflow-hidden rounded-xl border border-line bg-surface lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
          <div className="p-6 pb-7 sm:p-10 sm:pb-8">
            <h1 className="text-[1.9rem] leading-[1.12] tracking-[-0.03em] text-balance text-ink sm:text-[2.4rem] [&:lang(bn)]:leading-[1.35]">
              {step.ready ? t.title : t.setTitle}
            </h1>
            <p className="mt-4 text-muted">{step.ready ? t.enter : t.setLede}</p>
          </div>
          {step.link && step.key ? (
            <SetUp t={t} locale={locale} link={step.link} secret={step.key} />
          ) : (
            <div
              aria-hidden
              className="hidden place-items-center bg-linear-160 from-midnight to-midnight-2 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:grid"
            >
              <Phone />
            </div>
          )}
          <form
            noValidate
            onSubmit={submit}
            className={cn('p-6 sm:p-10 lg:pt-0', step.ready && 'max-lg:pt-0')}
          >
            <label htmlFor="second-step" className="text-[15px] font-medium">
              {t.code}
            </label>
            <div className="mt-2">
              <OtpInput
                id="second-step"
                label={t.code}
                value={code}
                onChange={setCode}
                onComplete={(value) => void send(value)}
                invalid={error !== undefined}
                autoFocus={step.ready}
                aria-describedby="second-step-msg"
              />
            </div>
            <FieldMessage id="second-step" error={error} hint={t.lost} errorPrefix={errorPrefix} />
            <Button
              type="submit"
              className="mt-6 max-sm:w-full"
              loading={sending}
              loadingText={t.checking}
            >
              {t.open}
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}

/** How to put the key into an app: the QR code on a computer, a link on the phone itself. */
function SetUp({
  t,
  locale,
  link,
  secret,
}: {
  t: Words;
  locale: Locale;
  link: string;
  secret: string;
}) {
  const matrix = qrMatrix(link);
  return (
    <section className="bg-linear-160 from-midnight to-midnight-2 p-6 text-white sm:p-10 lg:col-start-2 lg:row-span-2 lg:row-start-1">
      <ol className="grid gap-4">
        {t.steps.map((line, i) => (
          <li key={line} className="flex gap-4">
            <span
              aria-hidden
              className="grid size-8 shrink-0 place-items-center rounded-full bg-sun text-[15px] font-medium text-ink"
            >
              {localDigits(String(i + 1), locale)}
            </span>
            <span className="pt-1">{line}</span>
          </li>
        ))}
      </ol>
      <svg
        viewBox={`-3 -3 ${matrix.length + 6} ${matrix.length + 6}`}
        className="mt-8 hidden size-56 rounded-md bg-surface text-ink sm:block"
        role="img"
        aria-label={t.qr}
        shapeRendering="crispEdges"
      >
        <path d={qrPath(matrix)} fill="currentColor" />
      </svg>
      <a href={link} className={cn('mt-7 sm:hidden', buttonStyles({ variant: 'secondary' }))}>
        {t.onPhone}
      </a>
      <p className="mt-6 text-sm text-white/75">{t.key}</p>
      <p className="mt-1 font-mono text-[15px] select-all">{secret.match(/.{1,4}/g)?.join(' ')}</p>
    </section>
  );
}

/** Our own drawing: a phone showing six digits. */
function Phone() {
  return (
    <svg viewBox="0 0 160 240" className="h-64 w-auto" fill="none">
      <rect x="22" y="8" width="116" height="224" rx="18" className="fill-surface/10" />
      <rect x="22" y="8" width="116" height="224" rx="18" className="stroke-white/60" />
      <path d="M68 20h24" strokeWidth="3" strokeLinecap="round" className="stroke-white/50" />
      <rect x="36" y="92" width="88" height="44" rx="10" className="fill-sun" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <circle key={i} cx={47 + i * 13.2} cy="114" r="3.6" className="fill-ink" />
      ))}
      <path
        d="M80 48a14 14 0 0 1 14 14v8H66v-8a14 14 0 0 1 14-14Z"
        strokeWidth="3"
        className="stroke-white"
      />
      <path
        d="M52 158h56M60 172h40"
        strokeWidth="3"
        strokeLinecap="round"
        className="stroke-white/40"
      />
    </svg>
  );
}
