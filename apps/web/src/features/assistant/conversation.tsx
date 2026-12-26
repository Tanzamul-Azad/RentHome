import { useEffect, type RefObject } from 'react';
import type { AssistantReply } from '@findspace/contracts';
import type { Locale } from '@findspace/i18n/locales';
import { cn } from '@findspace/ui/cn';
import { useSession } from '@/features/auth/session';
import { savedAlerts } from '@/features/saved/alerts-store';
import { useUserResource } from '@/features/saved/user-resource';
import { Answer } from './answer';
import { AssistantMark } from './mark';
import { News } from './news';
import { queryOf } from './say';
import { useAssistant } from './store';
import type { AssistantText } from './text';

interface ConversationProps {
  log: RefObject<HTMLDivElement | null>;
  locale: Locale;
  text: AssistantText;
  /** The home whose page is open. */
  listing: string | null;
  onAsk: (question: string) => void;
  onRetry: () => void;
  onLeave: () => void;
}

/** What was said, with news from the person's alerts above it and things to say next under it. */
export function Conversation({
  log,
  locale,
  text,
  listing,
  onAsk,
  onRetry,
  onLeave,
}: ConversationProps) {
  const { a } = text;
  const { messages, waiting, problem } = useAssistant();

  const user = useSession();
  const alerts = useUserResource(savedAlerts, user === undefined ? undefined : (user?.id ?? null));
  const news = alerts.data.filter((alert) => alert.newPlaces.length > 0);

  // Each question goes to the top of the view, with room under it for the answer.
  const asked = messages.findLast(({ who }) => who === 'person')?.id;
  useEffect(() => {
    const latest = log.current?.querySelector<HTMLElement>(`[data-message="${asked}"]`);
    if (!latest || !log.current) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    log.current.scrollTo({ top: latest.offsetTop - 16, behavior: still ? 'auto' : 'smooth' });
  }, [asked, log, waiting]);

  const last = messages.at(-1);
  const empty = messages.length === 0;
  const suggestions = empty
    ? Object.values(listing ? a.hereExamples : a.examples)
    : last?.who === 'assistant' && !waiting
      ? nextSteps(last.reply, a)
      : [];
  const now = new Date();

  return (
    <div
      ref={log}
      role="log"
      aria-label={a.label}
      aria-busy={waiting}
      tabIndex={0}
      className={cn(
        'relative flex-1 overflow-y-auto overscroll-contain px-4 py-5 focus-visible:outline-offset-[-3px]',
        // Over the page, the sheet's own ground rises over the midnight head.
        'max-lg:-mt-7 max-lg:bg-canvas',
        empty ? 'max-lg:flex max-lg:flex-col' : 'max-lg:rounded-t-xl',
      )}
    >
      {news.length > 0 && (
        <div className="mb-5">
          <News alerts={news} locale={locale} text={text} onLeave={onLeave} />
        </div>
      )}
      {empty && (
        // Phones and tablets: the greeting fills the head, so the first questions are in thumb reach.
        <div className="max-lg:relative max-lg:order-first max-lg:-mx-4 max-lg:-mt-5 max-lg:flex max-lg:shrink-0 max-lg:grow max-lg:flex-col max-lg:justify-end max-lg:bg-midnight max-lg:px-5 max-lg:pt-6 max-lg:pb-12 max-lg:text-on-midnight max-lg:after:absolute max-lg:after:inset-x-0 max-lg:after:bottom-0 max-lg:after:h-7 max-lg:after:rounded-t-xl max-lg:after:bg-canvas">
          <p className="text-2xl leading-snug tracking-[-0.02em] max-lg:text-[2rem] max-lg:text-balance">
            {a.start}
          </p>
          <p className="mt-1.5 text-[16px] leading-relaxed text-muted max-lg:mt-3 max-lg:text-on-midnight-muted">
            {a.startBody}
          </p>
        </div>
      )}
      <div className="grid grid-cols-1 gap-5">
        {messages.map((message) =>
          message.who === 'person' ? (
            <p
              key={message.id}
              data-message={message.id}
              className="ml-10 justify-self-end rounded-lg rounded-br-xs bg-navy px-4 py-2.5 text-[16px] leading-relaxed break-words text-canvas"
            >
              <span className="sr-only">{a.you}: </span>
              {message.text}
            </p>
          ) : (
            <div key={message.id} className="animate-fade-in">
              <span className="sr-only">{a.bot}: </span>
              <Answer
                words={message.text}
                reply={message.reply}
                listing={listing}
                locale={locale}
                text={text}
                now={now}
                onLeave={onLeave}
              />
            </div>
          ),
        )}
        {waiting && (
          <p className="flex items-center gap-2 text-muted">
            <AssistantMark className="size-6 motion-safe:animate-pulse" />
            {a.thinking}
          </p>
        )}
        {problem && (
          <div role="alert" className="rounded-md bg-sun-soft p-4">
            <p>{a.failed[problem]}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-1 inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-4"
            >
              {a.failed.retry}
            </button>
          </div>
        )}
      </div>
      {suggestions.length > 0 && (
        <ul className={cn('mt-5 flex flex-wrap gap-2', empty && 'max-lg:mt-0 max-lg:flex-col')}>
          {suggestions.map((suggestion) => (
            <li key={suggestion}>
              <button
                type="button"
                onClick={() => onAsk(suggestion)}
                className={cn(
                  'min-h-11 rounded-md bg-tint-sky px-3.5 py-2 text-left text-[15px] text-navy hover:bg-tint-mist',
                  empty && 'max-lg:min-h-12 max-lg:w-full max-lg:px-4 max-lg:text-[16px]',
                )}
              >
                {suggestion}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** What people usually say next to a search: at most two, and only what would change it. */
function nextSteps({ search }: AssistantReply, a: AssistantText['a']): string[] {
  if (!search) return [];
  const query = queryOf(search.params);
  return [
    ...(search.total > 1 && query.sort !== 'price' ? [a.next.price] : []),
    ...(search.total > 3 && !query.has.includes('wifi') ? [a.next.wifi] : []),
    ...(search.total < 2 && query.area.length > 0 ? [a.next.anywhere] : []),
  ];
}
