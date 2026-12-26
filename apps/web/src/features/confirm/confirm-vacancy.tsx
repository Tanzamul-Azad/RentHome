'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { VacancyPlace, type VacancyAnswer } from '@findspace/contracts';
import { CircleCheck } from 'lucide-react';
import { fill, formatAgo, formatTaka } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { Button, buttonStyles } from '@findspace/ui/button';
import { Skeleton } from '@findspace/ui/skeleton';
import { ListingPhoto } from '@/features/listing/listing-photo';
import { samplePhoto } from '@/features/listing/sample-photo';
import { placeName, type PlaceWords } from '@/features/messages/place-name';
import type { Dictionary } from '@/i18n/dictionary';
import { api, ApiError, type Schema } from '@/lib/api';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';

type Problem = 'used' | 'expired' | 'failed';
type View =
  | { step: 'loading' }
  | { step: 'ask'; place: VacancyPlace }
  | { step: 'done'; place: VacancyPlace; answer: VacancyAnswer }
  | { step: 'problem'; problem: Problem };

const nothing: Schema<true> = { safeParse: () => ({ success: true, data: true }) };
/** The link's key is after "#", so it never reaches a server log or another site. */
const token = () => location.hash.slice(1);
const problemOf = (error: unknown): Problem => {
  const code = error instanceof ApiError ? error.code : '';
  return code === 'LINK_USED' ? 'used' : code === 'LINK_EXPIRED' ? 'expired' : 'failed';
};

/** One question from an email, answered with one tap and no sign-in. */
export function ConfirmVacancy({
  locale,
  t,
  words,
}: {
  locale: Locale;
  t: Dictionary['confirm'];
  words: PlaceWords;
}) {
  const [view, setView] = useState<View>({ step: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState<VacancyAnswer>();
  const key = useIdempotencyKey();

  useEffect(() => {
    const stop = new AbortController();
    api('/v1/vacancy/look', {
      method: 'POST',
      body: { token: token() || '-' },
      schema: VacancyPlace,
      signal: stop.signal,
    }).then(
      (place) => setView({ step: 'ask', place }),
      (error: unknown) => {
        if (!stop.signal.aborted) setView({ step: 'problem', problem: problemOf(error) });
      },
    );
    return () => stop.abort();
  }, [attempt]);

  async function answer(place: VacancyPlace, action: VacancyAnswer) {
    setBusy(action);
    try {
      await api('/v1/vacancy/answer', {
        method: 'POST',
        body: { token: token(), action },
        schema: nothing,
        idempotencyKey: key.get(),
      });
      setView({ step: 'done', place, answer: action });
    } catch (error) {
      setView({ step: 'problem', problem: problemOf(error) });
    }
    setBusy(undefined);
  }

  if (view.step === 'loading')
    return (
      <div role="status" className="grid gap-8 py-8 md:grid-cols-2 md:py-14">
        <span className="sr-only">{t.loading}</span>
        <Skeleton className="aspect-[4/3] rounded-lg" />
        <Skeleton className="h-40 rounded-lg" />
      </div>
    );

  const manage = (
    <Link href={`/${locale}/host`} className={buttonStyles({ variant: 'secondary' })}>
      {t.manage}
    </Link>
  );
  if (view.step === 'problem')
    return (
      <section role="alert" className="max-w-2xl py-14 md:py-24">
        <h1 className={title}>{t[view.problem].title}</h1>
        <p className="mt-4 text-lg text-muted">{t[view.problem].body}</p>
        <div className="mt-7 flex flex-wrap gap-3 max-sm:*:w-full">
          {view.problem === 'failed' && (
            <Button
              onClick={() => {
                setView({ step: 'loading' });
                setAttempt((n) => n + 1);
              }}
            >
              {t.retry}
            </Button>
          )}
          {manage}
        </div>
      </section>
    );

  const { place } = view;
  return (
    <section className="grid items-center gap-8 py-6 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] md:gap-14 md:py-14">
      {place.photoUrl && (
        <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-tint-mist">
          <ListingPhoto
            src={samplePhoto(place.photoUrl)}
            alt=""
            unavailable=""
            sizes="(min-width: 768px) 55vw, 100vw"
          />
        </div>
      )}
      <div>
        <p className="text-lg text-muted">
          {fill(t.place, {
            place: placeName(place, words, locale),
            rent: formatTaka(place.rent, locale),
          })}
        </p>
        {view.step === 'ask' ? (
          <>
            <h1 className={`mt-2 ${title}`}>{t.question}</h1>
            {place.confirmedAt && (
              <p className="mt-4 text-muted">
                {fill(t.last, { ago: formatAgo(new Date(place.confirmedAt), new Date(), locale) })}
              </p>
            )}
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <Button
                loading={busy === 'confirm'}
                disabled={busy === 'rented'}
                onClick={() => void answer(place, 'confirm')}
              >
                {t.yes}
              </Button>
              <Button
                variant="secondary"
                loading={busy === 'rented'}
                disabled={busy === 'confirm'}
                onClick={() => void answer(place, 'rented')}
              >
                {t.rented}
              </Button>
            </div>
            <p className="mt-5 text-sm text-muted">{t.note}</p>
          </>
        ) : (
          <div role="status">
            <CircleCheck
              aria-hidden="true"
              className="mt-5 size-9 text-fresh-ink"
              strokeWidth={1.4}
            />
            <h1 className={`mt-4 ${title}`}>
              {view.answer === 'confirm' ? t.doneYes : t.doneRented}
            </h1>
            <p className="mt-4 text-lg text-muted">
              {view.answer === 'confirm' ? t.again : t.reopen}
            </p>
            <div className="mt-7">{manage}</div>
          </div>
        )}
      </div>
    </section>
  );
}

const title =
  'text-[2rem] leading-[1.1] tracking-[-0.035em] text-balance text-ink sm:text-[2.75rem] [&:lang(bn)]:leading-[1.3]';
