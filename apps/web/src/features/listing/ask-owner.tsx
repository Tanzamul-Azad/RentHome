'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CalendarDays, MessageCircle, Phone, Send } from 'lucide-react';
import { fill, localDigits } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { Button, buttonStyles } from '@findspace/ui/button';
import { cn } from '@findspace/ui/cn';
import { WhatsAppMark } from '@/components/whatsapp-mark';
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
  /** They also answer on WhatsApp. */
  whatsapp: boolean;
  locale: Locale;
  t: Dictionary['detail']['ask'];
  problems: Dictionary['messages']['problems'];
  visit: Dictionary['messages']['visit'];
  finish: string;
}

type Action = 'message' | 'number' | 'visit' | 'whatsapp';
type Shown = Awaited<ReturnType<typeof import('@/features/messages/messages-api').showNumber>>;

/** Same limit as the API's; the contracts package would bring Zod into every listing page. */
const LONGEST = 1000;

// Loaded with the first action, so reading a listing never downloads the messaging code.
const messaging = () => import('@/features/messages/messages-api');

const VisitPicker = dynamic(() =>
  import('@/features/messages/visit-picker').then((m) => m.VisitPicker),
);

/**
 * Write to the owner without leaving the place, or see their number when they allow it. Signed out,
 * the words wait in this tab while the person signs in, and are back in the box when they return.
 */
export function AskOwner({
  id,
  place,
  name,
  calls,
  whatsapp,
  locale,
  t,
  problems,
  visit,
  finish,
}: AskOwnerProps) {
  const user = useSession();
  const box = useRef<HTMLTextAreaElement>(null);
  const field = useId();
  const key = useIdempotencyKey();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState<Action>();
  const [picking, setPicking] = useState(false);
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

  async function run(kind: Action, action: () => Promise<void>) {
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
  const visitAt = (at: Date) =>
    run('visit', async () => {
      const { askVisit } = await messaging();
      const thread = await askVisit(id, at, key.get());
      key.reset();
      setSentTo(thread.id);
    });
  const onWhatsApp = () =>
    run('whatsapp', async () => {
      const { writeOnWhatsApp } = await import('@/features/messages/whatsapp');
      await writeOnWhatsApp(id, fill(t.whatsappText, { place }));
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

      {picking && !sentTo && (
        <div className="mt-4 border-t border-line pt-4">
          <VisitPicker
            busy={busy === 'visit'}
            locale={locale}
            t={visit}
            onPick={(at) => void visitAt(at)}
            onClose={() => setPicking(false)}
          />
        </div>
      )}

      <div className="mt-2.5 grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-2">
        {!picking && !sentTo && (
          <Way signIn={signedOut ? signIn : undefined} onPress={() => setPicking(true)}>
            <CalendarDays aria-hidden="true" strokeWidth={1.7} />
            {signedOut ? visit.signIn : visit.open}
          </Way>
        )}
        {whatsapp && (
          <Way
            signIn={signedOut ? signIn : undefined}
            busy={busy === 'whatsapp'}
            onPress={() => void onWhatsApp()}
          >
            <WhatsAppMark />
            {t.whatsapp}
          </Way>
        )}
        {calls &&
          (number ? (
            <a
              href={`tel:${number.phone}`}
              className={cn(buttonStyles({ variant: 'secondary', size: 'md' }), 'tabular-nums')}
            >
              <Phone aria-hidden="true" strokeWidth={1.7} />
              {fill(t.call, { phone: localDigits(number.phone, locale) })}
            </a>
          ) : (
            <Way
              signIn={signedOut ? signIn : undefined}
              busy={busy === 'number'}
              onPress={() => void reveal()}
            >
              <Phone aria-hidden="true" strokeWidth={1.7} />
              {signedOut ? t.numberSignIn : t.number}
            </Way>
          ))}
      </div>
      {number?.hours && (
        <p className="mt-2 text-[13px] text-muted">
          {formatCallHours(number.hours, locale, t.hours)}
        </p>
      )}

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

/** One more way to reach the owner; signed out, it leads to sign-in first. */
function Way({
  signIn,
  busy = false,
  onPress,
  children,
}: {
  signIn: string | undefined;
  busy?: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  if (signIn)
    return (
      <Link href={signIn} className={buttonStyles({ variant: 'secondary', size: 'md' })}>
        {children}
      </Link>
    );
  return (
    <Button size="md" variant="secondary" loading={busy} onClick={onPress}>
      {children}
    </Button>
  );
}
