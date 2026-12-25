'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Thread as ThreadData } from '@renthome/contracts';
import { ArrowLeft, Ban, Ellipsis, ExternalLink, Flag, ImageOff } from 'lucide-react';
import { fill, formatDay, formatYear } from '@renthome/i18n/format';
import { MenuAction, MenuLink, MenuPopover } from '@renthome/ui/menu-popover';
import { Skeleton } from '@renthome/ui/skeleton';
import { toast } from '@renthome/ui/toast';
import { ListingPhoto } from '@/features/listing/listing-photo';
import { samplePhoto } from '@/features/listing/sample-photo';
import { ApiError, newIdempotencyKey } from '@/lib/api';
import { Bubble } from './bubble';
import { Composer } from './composer';
import { fetchThread, inbox, markRead, problemText, reply, setBlocked } from './messages-api';
import type { MessagesProps } from './messages-page';
import { placeName } from './place-name';
import { refreshUnread } from './unread';

/** An answer shows up within this long while the conversation is open and on screen. */
const LOOK_EVERY = 10_000;

interface Outgoing {
  key: string;
  text: string;
  at: string;
  failed: string | null;
}

const dayOf = (at: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date(at));

/** "Today", "Yesterday" or the date, for a day as "YYYY-MM-DD" in Dhaka. */
function dayName(day: string, { t, locale }: MessagesProps): string {
  const now = Date.now();
  if (day === dayOf(new Date(now).toISOString())) return t.today;
  if (day === dayOf(new Date(now - 86_400_000).toISOString())) return t.yesterday;
  return formatDay(day, locale);
}

/** One conversation: who it is with and about which place, the messages, and the writing line. */
export function Thread({ id, data }: { id: string; data: MessagesProps }) {
  const { t, locale, words } = data;
  const [thread, setThread] = useState<ThreadData>();
  const [outgoing, setOutgoing] = useState<Outgoing[]>([]);
  const [missing, setMissing] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const count = (thread?.messages.length ?? 0) + outgoing.length;

  const accept = (next: ThreadData) => {
    setThread(next);
    inbox.update((rows) =>
      [{ ...next, unread: 0 }, ...rows.filter((row) => row.id !== next.id)].sort(
        (a, b) => Date.parse(b.last?.at ?? '') - Date.parse(a.last?.at ?? ''),
      ),
    );
  };

  useEffect(() => {
    const stop = new AbortController();
    const look = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const next = await fetchThread(id, stop.signal);
        accept(next);
        if (next.unread > 0) void markRead(id).then(refreshUnread, () => undefined);
      } catch (error) {
        if (error instanceof ApiError && error.code === 'NOT_FOUND') setMissing(true);
      }
    };
    void look();
    const timer = setInterval(() => void look(), LOOK_EVERY);
    document.addEventListener('visibilitychange', look);
    return () => {
      stop.abort();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', look);
    };
  }, [id]);

  // The newest message is what people came for.
  useLayoutEffect(() => {
    const box = end.current?.parentElement;
    if (box) box.scrollTop = box.scrollHeight;
  }, [count]);

  const send = (text: string, key = newIdempotencyKey()) => {
    const entry = { key, text, at: new Date().toISOString(), failed: null };
    setOutgoing((all) => [...all.filter((item) => item.key !== key), entry]);
    reply(id, text, key).then(
      (next) => {
        setOutgoing((all) => all.filter((item) => item.key !== key));
        accept(next);
      },
      (error: unknown) =>
        setOutgoing((all) =>
          all.map((item) =>
            item.key === key ? { ...item, failed: problemText(error, t.problems) } : item,
          ),
        ),
    );
  };

  if (missing) return <p className="p-8 text-lg text-muted">{t.pick}</p>;
  if (!thread)
    return (
      <div role="status" className="grid content-start gap-4 p-5 md:p-7">
        <span className="sr-only">{t.loading}</span>
        <Skeleton className="h-14 w-72 max-w-full rounded-md" />
        <Skeleton className="mt-6 h-16 w-2/3 rounded-lg" />
        <Skeleton className="ml-auto h-16 w-1/2 rounded-lg" />
      </div>
    );

  const { place, blocked } = thread;
  const person = thread.with?.firstName[locale] ?? null;
  const name = placeName(place, words, locale);
  const days = thread.messages.reduce<[string, ThreadData['messages']][]>((groups, message) => {
    const day = dayOf(message.at);
    const latest = groups.at(-1);
    if (latest?.[0] === day) latest[1].push(message);
    else groups.push([day, [message]]);
    return groups;
  }, []);
  const change = (block: boolean) =>
    setBlocked(id, block).then(accept, (error: unknown) => toast(problemText(error, t.problems)));

  return (
    <section aria-label={person ?? t.gone} className="flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-3 border-b border-line p-3 md:gap-4 md:px-6 md:py-4">
        <Link
          href={`/${locale}/messages`}
          aria-label={t.back}
          className="grid size-11 shrink-0 place-items-center rounded-full text-navy hover:bg-subtle lg:hidden"
        >
          <ArrowLeft aria-hidden="true" className="size-5" strokeWidth={1.7} />
        </Link>
        <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-sm bg-tint-mist md:h-14 md:w-20">
          {place.photoUrl ? (
            <ListingPhoto src={samplePhoto(place.photoUrl)} alt="" unavailable="" sizes="96px" />
          ) : (
            <ImageOff aria-hidden="true" className="absolute inset-0 m-auto size-5 text-muted" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg leading-tight font-medium text-ink">
            {person ?? t.gone}
            {person && (
              <span className="ml-2 text-sm font-normal text-muted">
                {thread.role === 'renter' ? t.lister : t.renter}
              </span>
            )}
          </h1>
          <p className="truncate text-sm text-muted">
            {name}
            {thread.with && (
              <span className="max-md:hidden">
                {' · '}
                {fill(t.since, { year: formatYear(thread.with.sinceYear, locale) })}
              </span>
            )}
          </p>
        </div>
        {place.shown && (
          <Link
            href={`/${locale}/listing/${place.id}`}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-navy underline-offset-4 hover:underline max-sm:hidden"
          >
            {t.seePlace}
            <ExternalLink aria-hidden="true" className="size-4" strokeWidth={1.6} />
          </Link>
        )}
        <MenuPopover
          trigger={
            <button
              type="button"
              aria-label={t.more}
              className="grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-subtle"
            >
              <Ellipsis aria-hidden="true" className="size-5" />
            </button>
          }
        >
          {place.shown && (
            <MenuLink>
              <Link href={`/${locale}/listing/${place.id}`}>
                <ExternalLink aria-hidden="true" className="text-navy" strokeWidth={1.75} />
                {t.seePlace}
              </Link>
            </MenuLink>
          )}
          <MenuLink>
            <Link href={`/${locale}/help?listing=${place.id}#report`}>
              <Flag aria-hidden="true" className="text-navy" strokeWidth={1.75} />
              {t.report}
            </Link>
          </MenuLink>
          {blocked !== 'them' && (
            <MenuAction onSelect={() => void change(blocked !== 'you')}>
              <Ban aria-hidden="true" className="text-accent" strokeWidth={1.75} />
              {blocked === 'you' ? t.unblock : t.block}
            </MenuAction>
          )}
        </MenuPopover>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 md:px-6">
        {!place.shown && <p className="mb-5 text-center text-sm text-muted">{t.offSearch}</p>}
        <div role="log" aria-label={t.thread}>
          {days.map(([day, messages]) => (
            <div key={day} className="mb-6">
              <p className="mb-4 text-center text-xs text-muted">{dayName(day, data)}</p>
              <ol className="grid gap-3">
                {messages.map((message) => (
                  <Bubble key={message.id} message={message} locale={locale} t={t} />
                ))}
              </ol>
            </div>
          ))}
          {outgoing.length > 0 && (
            <ol className="grid gap-3">
              {outgoing.map((item) => (
                <Bubble
                  key={item.key}
                  message={{ text: item.text, at: item.at, mine: true, warnings: [] }}
                  locale={locale}
                  t={t}
                  note={
                    item.failed ? (
                      <span role="alert" className="text-accent">
                        {item.failed}{' '}
                        <button
                          type="button"
                          className="min-h-11 font-medium underline underline-offset-4"
                          onClick={() => send(item.text, item.key)}
                        >
                          {t.resend}
                        </button>
                      </span>
                    ) : (
                      t.sending
                    )
                  }
                />
              ))}
            </ol>
          )}
        </div>
        <div ref={end} />
      </div>

      <footer className="border-t border-line p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-6 md:py-4">
        {blocked || !thread.with ? (
          <p className="py-2 text-[15px] text-muted">
            {blocked === 'you' ? t.blockedByYou : blocked ? t.blockedByThem : t.goneNote}
            {blocked === 'you' && (
              <button
                type="button"
                onClick={() => void change(false)}
                className="ml-3 min-h-11 font-medium text-navy underline underline-offset-4"
              >
                {t.unblock}
              </button>
            )}
          </p>
        ) : (
          <>
            <Composer onSend={send} t={t} />
            <p className="mt-2 text-xs text-muted">{t.rule}</p>
          </>
        )}
      </footer>
    </section>
  );
}
