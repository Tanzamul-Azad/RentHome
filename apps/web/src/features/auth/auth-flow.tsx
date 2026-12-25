'use client';

import { Suspense, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import type { AccountDetails, SessionUser, SignedIn, SignInMethod } from '@renthome/contracts';
import { fill } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { toast } from '@renthome/ui/toast';
import type { Dictionary } from '@/i18n/dictionary';
import { ApiError } from '@/lib/api';
import { AuthAside } from './auth-aside';
import type { ShownError } from './auth-error';
import type { AuthText } from './auth-text';
import { destination, googleProblem, isStep, safeNext, type Step } from './flow';
import { usePending, writePending, type Pending } from './pending';
import { setSessionUser, useSession } from './session';
import { moveTo, useSignInQuery } from './signin-url';
import { StartStep } from './start-step';
import { StepSkeleton } from './step-skeleton';
import { AboutStep, CodeStep, EmailStep, LookingStep, preloadSteps } from './steps';

export interface AuthFlowProps {
  locale: Locale;
  t: AuthText;
  /** Says that the person in the picture is made with AI. */
  person: string;
  types: Dictionary['search']['type'];
  /** The ways in that work right now. The rest of the page does not wait for them. */
  methods: Promise<SignInMethod[]>;
  /** "join" opens on the sign-up wording at /signup; the steps after it are the same. */
  mode?: 'signin' | 'join';
}

/** Every sign-in and sign-up step. The step, `next` and how Google ended come from the address. */
export function AuthFlow({ locale, t, person, types, methods, mode = 'signin' }: AuthFlowProps) {
  const router = useRouter();
  const query = useSignInQuery();
  const ready = query !== null;
  const params = new URLSearchParams(query ?? '');
  const requested = params.get('step');
  const step: Step = isStep(requested) ? requested : 'start';
  const next = safeNext(params.get('next'), locale);
  const google = params.get('google');
  const problem = googleProblem(google);
  const user = useSession();
  // Back from Google and signed in: the account is on its way, so no sign-in form is shown.
  const arriving = step === 'start' && google === 'done' && user !== null;
  const pending = usePending();
  // Set once the flow hands over to the next page, so the guard below cannot finish twice.
  const leaving = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef<Step | null>(null);

  // A new step is a new screen: start at the top and move focus to its heading, so screen
  // readers announce it. The code step focuses its code box itself. The first step shown after
  // loading is not a change.
  useEffect(() => {
    if (!ready || shownStep.current === step) return;
    const first = shownStep.current === null;
    shownStep.current = step;
    if (first) return;
    window.scrollTo({ top: 0 });
    if (step !== 'code') heading.current?.focus({ preventScroll: true });
  }, [ready, step]);

  const signedIn = Boolean(user);
  useEffect(() => (ready ? preloadSteps(signedIn) : undefined), [ready, signedIn]);

  const href = (to: Step, page: 'signin' | 'signup' = mode === 'join' ? 'signup' : 'signin') => {
    const query = new URLSearchParams();
    if (to !== 'start') query.set('step', to);
    if (next) query.set('next', next);
    const text = query.toString();
    return `/${locale}/${page}${text ? `?${text}` : ''}`;
  };
  const other = mode === 'join' ? href('start', 'signin') : href('start', 'signup');
  const go = (to: Step, mode: 'push' | 'replace' = 'push') => moveTo(href(to), mode);

  const finish = (signedIn: SessionUser, details: AccountDetails | null, returning: boolean) => {
    if (leaving.current) return;
    leaving.current = true;
    writePending(null);
    const name = signedIn.firstName;
    toast.success(
      returning
        ? name
          ? fill(t.done.welcomeBack, { name })
          : t.done.welcomeBackPlain
        : fill(t.done.welcome, { name: name ?? '' }),
    );
    router.replace(destination(locale, next, signedIn, details));
  };

  const onSignedIn = ({ user: signedIn }: SignedIn) => {
    setSessionUser(signedIn);
    writePending(null);
    if (signedIn.profileComplete) finish(signedIn, null, true);
    else go('about', 'replace');
  };

  // Keep people on steps that make sense for where they are.
  useEffect(() => {
    if (!ready || user === undefined || pending === undefined) return;
    const signedInStep = step === 'about' || step === 'looking';
    if (user && user.profileComplete && !signedInStep) finish(user, null, true);
    else if (user && !user.profileComplete && !signedInStep) go('about', 'replace');
    else if (!user && signedInStep) go('start', 'replace');
    else if (step === 'code' && !pending) go('start', 'replace');
    // Only re-check when the inputs change; `go` and `finish` are rebuilt every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, user, pending, step]);

  const codeSent = (sent: Pending) => {
    writePending(sent);
    go('code');
  };

  const initialError: ShownError | null = problem
    ? { error: new ApiError(0, problem), at: 0 }
    : null;

  const copy = {
    start: arriving
      ? { title: t.start.arriving, body: null }
      : mode === 'join'
        ? { title: t.start.joinTitle, body: t.start.joinBody }
        : { title: t.start.title, body: t.start.body },
    email: { title: t.email.title, body: null },
    code: { title: t.code.title, body: null },
    about: { title: t.about.title, body: t.about.body },
    looking: { title: t.looking.title, body: t.looking.body },
  }[step];
  const progress = step === 'about' ? 1 : step === 'looking' ? 2 : 0;
  const back =
    step === 'email' || step === 'code'
      ? pending?.channel === 'email' && step === 'code'
        ? 'email'
        : 'start'
      : null;

  return (
    <div
      data-bottom-bar="none"
      className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 md:mt-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]"
    >
      <section className="px-1 py-5 sm:p-8 md:p-12 lg:py-14 lg:pr-16 lg:pl-7">
        <div className="max-w-xl">
          {back && (
            <button
              type="button"
              onClick={() => go(back, 'replace')}
              className="-mt-2 -ml-3 mb-3 inline-flex h-11 items-center gap-2 rounded-full px-3 text-sm font-medium text-muted hover:bg-subtle hover:text-ink"
            >
              <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={2} />
              {t.common.back}
            </button>
          )}
          {progress > 0 && (
            <div className="mb-5">
              <p className="text-sm text-muted">{progress === 1 ? t.about.step : t.looking.step}</p>
              <div className="mt-2 grid grid-cols-2 gap-1.5" aria-hidden="true">
                <span className="h-1 rounded-full bg-navy" />
                <span
                  className={
                    progress === 2 ? 'h-1 rounded-full bg-navy' : 'h-1 rounded-full bg-line'
                  }
                />
              </div>
            </div>
          )}
          <h1
            key={`heading-${step}`}
            ref={heading}
            tabIndex={-1}
            className="title-reveal text-[2.125rem] leading-tight font-medium tracking-[-0.035em] text-balance outline-none sm:text-[2.4rem] md:text-[2.875rem]"
          >
            {copy.title}
          </h1>
          {copy.body && (
            <p key={copy.title} className="lead-reveal mt-3 text-muted">
              {copy.body}
            </p>
          )}

          <Suspense fallback={<StepSkeleton />}>
            {arriving && <StepSkeleton />}
            {step === 'start' && !arriving && (
              <StartStep
                key={problem ?? 'start'}
                t={t}
                locale={locale}
                methods={methods}
                next={next ?? ''}
                initialError={initialError}
                onCodeSent={codeSent}
                emailHref={href('email')}
                onEmail={() => go('email')}
              />
            )}
            {step === 'email' && (
              <EmailStep
                t={t}
                locale={locale}
                initialEmail={pending?.channel === 'email' ? pending.to : ''}
                onCodeSent={codeSent}
                onOtherWays={() => go('start', 'replace')}
                onSignedIn={onSignedIn}
              />
            )}
            {step === 'code' && pending && (
              <CodeStep
                t={t}
                locale={locale}
                pending={pending}
                onPendingChange={writePending}
                onChangeTarget={() =>
                  go(pending.channel === 'email' ? 'email' : 'start', 'replace')
                }
                onUseEmail={() => go('email', 'replace')}
                onSignedIn={onSignedIn}
              />
            )}
            {step === 'about' && user && (
              <AboutStep
                t={t}
                locale={locale}
                name={user.firstName ?? ''}
                onSaved={(saved) => {
                  setSessionUser(saved);
                  if (saved.intent === 'list') finish(saved, null, false);
                  else go('looking');
                }}
              />
            )}
            {step === 'looking' && user && (
              <LookingStep
                t={t}
                types={types}
                locale={locale}
                methods={methods}
                channels={{ sms: user.phoneMasked !== null, email: user.email !== null }}
                known={user.search}
                onDone={(details) => {
                  if (details) setSessionUser({ ...user, search: details.search });
                  finish(user, details, false);
                }}
              />
            )}
          </Suspense>

          {step === 'start' && !arriving && (
            <>
              <p className="mt-6 text-[15px]">
                {mode === 'join' ? t.start.haveAccount : t.start.newHere}{' '}
                <Link
                  href={other}
                  className="inline-flex min-h-11 items-center font-medium text-navy underline underline-offset-4 hover:text-ink"
                >
                  {mode === 'join' ? t.start.signInLink : t.start.joinLink}
                </Link>
              </p>
              <p className="mt-4 border-t border-line pt-6 text-sm text-muted">{t.start.privacy}</p>
            </>
          )}
        </div>
      </section>
      <AuthAside
        step={step}
        lister={!!next && /^\/..\/(list|host)/.test(next)}
        note={person}
        t={t.panel}
      />
    </div>
  );
}
