'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { MessageCircle, Phone, Send } from 'lucide-react';
import { fill, localDigits } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { Button, buttonStyles } from '@renthome/ui/button';
import { cn } from '@renthome/ui/cn';
import { useSession } from '@/features/auth/session';
import type { Dictionary } from '@/i18n/dictionary';
import { ApiError } from '@/lib/api';
import { formatCallHours } from '@/lib/call-hours';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';

interface AskOwnerProps {
  id: string;
  /** The place as a WhatsApp message names it: "Seat in East Rampura". */
  place: string;
  /** The owner's first name in the page's language. */
  name: string;
  /** The owner lets signed-in renters see their number. */
  calls: boolean;
  locale: Locale;
  t: Dictionary['detail']['ask'];
  problems: Dictionary['messages']['problems'];
  finish: string;
}

type Shown = Awaited<ReturnType<typeof import('@/features/messages/messages-api').showNumber>>;

/** Same limit as the API's; the contracts package would bring Zod into every listing page. */
const LONGEST = 1000;

/** "01712345678" as WhatsApp addresses it. */
const international = (phone: string) => phone.replace(/\D/g, '').replace(/^0/, '880');

// Loaded with the first action, so reading a listing never downloads the messaging code.
const messaging = () => import('@/features/messages/messages-api');

/**
 * Write to the owner without leaving the place, or see their number when they allow it. Signed out,
 * the words wait in this tab while the person signs in, and are back in the box when they return.
 */
export function AskOwner({ id, place, name, calls, locale, t, problems, finish }: AskOwnerProps) {
  const user = useSession();
  const box = useRef<HTMLTextAreaElement>(null);
  const field = useId();
  const key = useIdempotencyKey();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState<'message' | 'number'>();
  const [sentTo, setSentTo] = useState<string>();
  const [number, setNumber] = useState<Shown>();
  const [problem, setProblem] = useState<{ code: string; text: string }>();
  const kept = `ask:${id}`;
  const signedOut = user === null;

  // Back from signing in: the words return to the box, and the box is where the person left it.
  useEffect(() => {
    if (!user || sessionStorage.getItem(kept) === null) return;
    const frame = requestAnimationFrame(() => {
      setText(sessionStorage.getItem(kept) ?? '');
      sessionStorage.removeItem(kept);
      box.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [user, kept]);

  const signIn = `/${locale}/signin?next=${encodeURIComponent(`/${locale}/listing/${id}`)}`;

  async function run(kind: 'message' | 'number', action: () => Promise<void>) {
    setBusy(kind);
    setProblem(undefined);
    try {
      await action();
    } catch (error) {
      const code = error instanceof ApiError ? error.code : '';
      setProblem({ code, text: (await messaging()).problemText(error, problems) });
    }
    setBusy(undefined);
  }
  const send = () =>
    run('message', async () => {
      const { ask } = await messaging();
      const thread = await ask(id, text.trim(), key.get());
      key.reset();
      setSentTo(thread.id);
      setText('');
    });
  const reveal = () =>
    run('number', async () => setNumber(await (await messaging()).showNumber(id)));

  return (
    <section
      id="listing-ask"
      aria-labelledby={`${field}-title`}
      className="scroll-mt-20 px-5 pt-4 pb-4 md:px-6"
    >
      <h3 id={`${field}-title`} className="sr-only">
        {fill(t.title, { name })}
      </h3>
      {sentTo ? (
        <div role="status" className="mt-3 rounded-md bg-tint-mint p-4 text-[15px] text-ink">
          <p>{fill(t.sent, { name })}</p>
          <Link
            href={`/${locale}/messages/${sentTo}`}
            className="mt-1 inline-flex min-h-11 items-center gap-2 font-medium text-navy underline underline-offset-4"
          >
            <MessageCircle aria-hidden="true" className="size-4.5" strokeWidth={1.7} />
            {t.open}
          </Link>
        </div>
      ) : (
        <form
          className="mt-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!text.trim()) return box.current?.focus();
            void send();
          }}
        >
          <textarea
            ref={box}
            id={field}
            aria-label={fill(t.label, { name })}
            placeholder={fill(t.title, { name })}
            rows={2}
            maxLength={LONGEST}
            value={text}
            onChange={(event) => setText(event.target.value)}
            className={cn(
              'ui-input',
              'field-sizing-content block h-auto max-h-48 min-h-20 resize-none py-2.5',
            )}
          />
          <ul aria-label={t.quick} className="mt-2.5 flex flex-wrap gap-2">
            {t.questions
              .filter((question) => !text.includes(question))
              .map((question) => (
                <li key={question}>
                  <button
                    type="button"
                    onClick={() => {
                      setText((words) => [words.trim(), question].filter(Boolean).join(' '));
                      box.current?.focus();
                    }}
                    className="min-h-11 rounded-sm bg-tint-sky px-3 text-left text-sm text-navy hover:bg-tint-mist lg:min-h-9"
                  >
                    {question}
                  </button>
                </li>
              ))}
          </ul>
          {signedOut ? (
            <Link
              href={signIn}
              className={cn(buttonStyles({ block: true }), 'mt-4')}
              onClick={() => text.trim() && sessionStorage.setItem(kept, text.trim())}
            >
              {t.signIn}
            </Link>
          ) : (
            <Button
              type="submit"
              block
              className="mt-4"
              loading={busy === 'message'}
              loadingText={t.sending}
            >
              <Send aria-hidden="true" strokeWidth={1.7} />
              {t.send}
            </Button>
          )}
          {signedOut && text.trim() && (
            <p className="mt-2 text-[13px] text-muted">{t.signInNote}</p>
          )}
        </form>
      )}

      {calls &&
        (number ? (
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={`tel:${number.phone}`}
              className={cn(buttonStyles({ variant: 'secondary' }), 'flex-1 tabular-nums')}
            >
              <Phone aria-hidden="true" strokeWidth={1.7} />
              {fill(t.call, { phone: localDigits(number.phone, locale) })}
            </a>
            {number.whatsapp && (
              <a
                href={`https://wa.me/${international(number.phone)}?text=${encodeURIComponent(fill(t.whatsappText, { place }))}`}
                target="_blank"
                rel="noreferrer noopener"
                className={cn(buttonStyles({ variant: 'secondary' }), 'flex-1')}
              >
                <MessageCircle aria-hidden="true" strokeWidth={1.7} />
                {t.whatsapp}
              </a>
            )}
            {number.hours && (
              <p className="w-full text-[13px] text-muted">
                {formatCallHours(number.hours, locale, t.hours)}
              </p>
            )}
          </div>
        ) : signedOut ? (
          <Link
            href={signIn}
            className={cn(buttonStyles({ variant: 'secondary', block: true }), 'mt-2.5')}
          >
            <Phone aria-hidden="true" strokeWidth={1.7} />
            {t.numberSignIn}
          </Link>
        ) : (
          <Button
            type="button"
            block
            variant="secondary"
            className="mt-2.5"
            loading={busy === 'number'}
            onClick={() => void reveal()}
          >
            <Phone aria-hidden="true" strokeWidth={1.7} />
            {t.number}
          </Button>
        ))}

      {problem && (
        <p role="alert" className="mt-3 text-sm text-accent">
          {problem.text}
          {problem.code === 'PROFILE_NEEDED' && (
            <Link
              href={`/${locale}/signin?step=about`}
              className="ml-2 inline-flex min-h-11 items-center font-medium text-navy underline underline-offset-4"
            >
              {finish}
            </Link>
          )}
        </p>
      )}
    </section>
  );
}
