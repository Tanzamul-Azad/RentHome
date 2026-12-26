'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { fill, formatClock, formatNumber, formatTaka } from '@findspace/i18n/format';
import { sessionKnown, useSession } from '@/features/auth/session';
import { ApiError } from '@/lib/api';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { ContactSection } from './contact-section';
import { finishDraft, useDraft } from './draft';
import { PhotoSlots } from './photo-slots';
import { PlacePreview } from './place-preview';
import type { StepProps } from './step-types';
import { Progress, StepActions, StepColumns } from './step-parts';
import { usePlacePhotos } from './use-place-photos';

type Problem = 'signIn' | 'sms' | 'failed' | 'locked';

/** Step 3: photos, when it is free and how to reach the lister, everything entered, then send. */
export function ReviewStep({ locale, t, blocks }: StepProps) {
  const draft = useDraft();
  const router = useRouter();
  const user = useSession();
  const key = useIdempotencyKey();
  const photos = usePlacePhotos(draft.placeId);
  const [sending, setSending] = useState<string>();
  const [problem, setProblem] = useState<Problem>();
  const [attempt, setAttempt] = useState(0);
  const alert = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (attempt) alert.current?.focus();
  }, [attempt]);

  const r = t.list.review;
  const p = t.list.place;
  const c = t.list.cost;
  const n = (value: number) => formatNumber(value, locale);
  const block = blocks.find((option) => option.id === draft.block);
  const floorDone =
    draft.floor !== null &&
    draft.floors !== null &&
    draft.floors > 0 &&
    draft.floor <= draft.floors;
  const advanceDone = draft.advanceMonths === null || draft.advanceMonths <= 99;

  // Both steps in a few words: what is answered, and by name what is not.
  const answers = [
    {
      title: t.list.stepNames.place,
      href: `/${locale}/list/place?edit=review`,
      given: [
        block && (block.name.includes(block.area) ? block.name : `${block.name}, ${block.area}`),
        draft.floor !== null && draft.floors !== null
          ? fill(t.facts.floor, { floor: n(draft.floor), floors: n(draft.floors) })
          : null,
        draft.bathroom &&
          (draft.bathroom === 'attached' ? t.facts.bathAttached : t.facts.bathShared),
        draft.gender && (draft.gender === 'any' ? p.genderAny : t.gender[draft.gender]),
        ...draft.features.map((key) => t.features[key]),
        ...draft.options.map((key) => t.options[key]),
        draft.gate ? `${p.gateShort} ${formatClock(draft.gate, locale)}` : null,
      ],
      missing: [
        !draft.category && p.type,
        !block && p.blockShort,
        !floorDone && p.floor,
        !draft.bathroom && p.bathroom,
        !draft.gender && p.gender,
      ],
    },
    {
      title: t.list.stepNames.cost,
      href: `/${locale}/list/cost`,
      given: (
        [
          [c.rentShort, draft.rent],
          [c.service, draft.serviceCharge],
          [c.utilitiesShort, draft.utilitiesEstimate],
        ] as const
      )
        .filter(([, amount]) => amount !== null)
        .map(([label, amount]) => `${label} ${formatTaka(amount ?? 0, locale)}`)
        .concat(draft.advanceMonths === null ? [] : [`${c.advance}: ${n(draft.advanceMonths)}`]),
      missing: [!draft.rent && c.rentShort, !advanceDone && c.advance],
    },
  ].map((step) => ({
    ...step,
    given: step.given.filter(Boolean).join(', '),
    missing: step.missing.filter((name) => name !== false),
  }));

  const [phone, setPhone] = useState('');
  const agent = draft.authority === 'agent';
  const contactDone =
    !!draft.available && (draft.authority === 'owner' || (agent && !!phone.trim()));
  const ready = contactDone && answers.every((step) => step.missing.length === 0);

  async function send() {
    setProblem(undefined);
    setSending(r.sending);
    // Tapped before the page knows who this is: ask first, rather than sending them to sign in.
    if (!(user === undefined ? await sessionKnown() : user)) {
      setSending(undefined);
      setProblem('signIn');
      return;
    }
    try {
      const { sendDraft } = await import('./place-api');
      const { id, sent } = await sendDraft(
        draft,
        key.get(),
        (photo, total) => setSending(fill(r.sendingPhoto, { n: n(photo), total: n(total) })),
        agent ? phone.trim() : undefined,
      );
      key.reset();
      finishDraft();
      router.push(`/${locale}/list/done?result=${sent ? 'sent' : 'saved'}&place=${id}`, {
        transitionTypes: ['nav-forward'],
      });
    } catch (error) {
      setSending(undefined);
      const locked = error instanceof ApiError && error.code === 'LISTING_LOCKED';
      if (locked) finishDraft();
      setProblem(
        locked
          ? 'locked'
          : error instanceof ApiError && error.code === 'SMS_UNAVAILABLE'
            ? 'sms'
            : 'failed',
      );
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (sending || photos.busy) return;
        if (!ready) setAttempt((count) => count + 1);
        else void send();
      }}
    >
      <Progress step="review" t={t} locale={locale} />
      {attempt > 0 && !ready && (
        <div ref={alert} tabIndex={-1} role="alert" className="mb-6 rounded-lg bg-sun-soft p-5">
          <p>{r.incomplete}</p>
          {answers
            .filter((step) => step.missing.length > 0)
            .map((step) => (
              <Link
                key={step.href}
                href={step.href}
                className="mr-5 inline-flex min-h-11 items-center underline underline-offset-4"
              >
                {step.title}
              </Link>
            ))}
          {!contactDone && (
            <a
              href="#place-contact"
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              {r.when}
            </a>
          )}
        </div>
      )}

      <StepColumns
        aside={<PlacePreview photos={photos.photos} blocks={blocks} locale={locale} t={t} />}
      >
        <PhotoSlots t={t} locale={locale} source={photos} />
        <div id="place-contact" className="mt-7 scroll-mt-24">
          <ContactSection t={t} tried={attempt > 0} />
          {agent && (
            <label className="block rounded-lg bg-tint-sky p-5 font-medium">
              {r.ownerPhone}
              <input
                type="tel"
                autoComplete="off"
                maxLength={20}
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                aria-invalid={attempt > 0 && !phone.trim()}
                className="mt-2 block min-h-12 w-full rounded-sm border border-ink bg-canvas px-3"
              />
            </label>
          )}
        </div>

        <section
          aria-label={r.summary}
          className="divide-y divide-line rounded-xl border border-line bg-surface px-5 md:px-8"
        >
          {answers.map((step) => (
            <div key={step.title} className="flex items-start justify-between gap-6 py-4">
              <div className="min-w-0">
                <h2 className="text-lg">{step.title}</h2>
                {step.given && <p className="mt-0.5 text-[15px] text-muted">{step.given}</p>}
                {step.missing.length > 0 && (
                  <p className="mt-1 text-[15px] text-accent">
                    {r.missing}: {step.missing.join(', ')}
                  </p>
                )}
              </div>
              <Link
                href={step.href}
                transitionTypes={['nav-back']}
                aria-label={fill(r.editStep, { step: step.title })}
                className="inline-flex min-h-11 shrink-0 items-center text-[15px] text-navy underline underline-offset-4"
              >
                {r.edit}
              </Link>
            </div>
          ))}
        </section>

        <section className="rounded-xl bg-tint-mint p-5 md:p-8" aria-labelledby="after-sending">
          <h2 id="after-sending" className="text-[1.375rem] leading-snug tracking-[-0.02em]">
            {r.next}
          </h2>
          <ol className="mt-4 grid gap-4 text-[15px] md:grid-cols-3 md:gap-6">
            {[r.visit, r.live, t.list.intro.weekly].map((line, i) => (
              <li key={line} className="flex gap-3 md:block">
                <span className="text-xl text-fresh-ink tabular-nums md:mb-1 md:block">
                  {n(i + 1)}
                </span>
                {line}
              </li>
            ))}
          </ol>
          <p className="mt-5 text-[15px] text-muted">{r.notLive}</p>
        </section>

        {problem && <SendProblem problem={problem} locale={locale} t={t} />}
        <StepActions
          back={{ href: `/${locale}/list/cost`, label: t.list.back }}
          busy={!!sending || photos.busy}
        >
          <span role="status">{sending ?? r.submit}</span>
        </StepActions>
      </StepColumns>
    </form>
  );
}

/** Why the place was not sent, with the way on. */
function SendProblem({
  problem,
  locale,
  t,
}: Pick<StepProps, 'locale' | 't'> & { problem: Problem }) {
  const r = t.list.review;
  const { text, go } = {
    signIn: {
      text: r.signInToSend,
      go: {
        href: `/${locale}/signin?next=${encodeURIComponent(`/${locale}/list/review`)}`,
        label: r.signIn,
      },
    },
    locked: { text: r.alreadySent, go: { href: `/${locale}/host`, label: t.list.done.places } },
    sms: { text: r.smsOff, go: null },
    failed: { text: r.sendFailed, go: null },
  }[problem];
  return (
    <div role="alert" className="rounded-lg bg-sun-soft p-5 text-ink">
      <p>{text}</p>
      {go && (
        <Link
          className="mt-2 inline-flex min-h-11 items-center font-medium text-navy underline underline-offset-4"
          href={go.href}
        >
          {go.label}
        </Link>
      )}
    </div>
  );
}
