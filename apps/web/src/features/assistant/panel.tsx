'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowUp, RotateCcw, X } from 'lucide-react';
import { assistantLimits, type AssistantReply } from '@findspace/contracts';
import type { Locale } from '@findspace/i18n/locales';
import { cn } from '@findspace/ui/cn';
import { SidePanel, SidePanelClose, SidePanelTitle } from '@findspace/ui/side-panel';
import { BrandText } from '@/components/wordmark';
import { useMediaQuery } from '@/features/search/use-media-query';
import { Conversation } from './conversation';
import { AssistantMark } from './mark';
import { pageHref } from './pages';
import { say } from './say';
import { ask, closeAssistant, send, startOver, takePending, useAssistant } from './store';
import type { AssistantText } from './text';
import { useKeyboardRoom } from './use-keyboard-room';

/** Beside the page from here up; below it is a sheet over it, docked to the right on tablets. */
const BESIDE = '(min-width: 1024px)';

interface PanelProps {
  locale: Locale;
  text: AssistantText;
}

export function Panel({ locale, text }: PanelProps) {
  const { a } = text;
  const { messages, pending, waiting, opener, openedAt } = useAssistant();
  const beside = useMediaQuery(BESIDE);
  const room = useKeyboardRoom(!beside);
  const router = useRouter();
  const pathname = usePathname();
  const listing = /\/listing\/([\w-]+)$/.exec(pathname)?.[1] ?? null;
  const input = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState('');
  const model = useModel();

  const leave = useCallback(() => {
    if (!matchMedia(BESIDE).matches) closeAssistant();
  }, []);

  const follow = useCallback(
    (reply: AssistantReply | null) => {
      if (reply?.go) {
        leave();
        router.push(pageHref(locale, reply.go, listing));
      } else if (reply?.search && pathname === `/${locale}/search` && matchMedia(BESIDE).matches) {
        // Beside the results, the page follows the conversation.
        router.push(`${pathname}?${reply.search.params}`, { scroll: false });
      }
    },
    [leave, listing, locale, pathname, router],
  );
  const options = useCallback(
    () => ({ listing, say: (reply: AssistantReply) => say(reply, locale, text, new Date()) }),
    [listing, locale, text],
  );
  const put = useCallback(
    (question: string) => void ask(question, options()).then(follow),
    [follow, options],
  );

  // Over the page, it stays behind when the page changes (sign-in from the prompt, browser Back).
  useEffect(() => {
    if (pathname !== openedAt) leave();
  }, [leave, openedAt, pathname]);

  // A question asked before the panel was there (the landing's search box).
  useEffect(() => {
    if (!pending) return;
    const question = takePending();
    if (question) put(question);
  }, [pending, put]);

  /** Beside the page the next question follows; over it, the keyboard makes room for the answer.
      Moved there by us and not with Tab, so without the ring. */
  const goOn = () =>
    (beside ? input : log).current?.focus({ preventScroll: true, focusVisible: beside });

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (!draft.trim() || waiting) return;
    put(draft);
    setDraft('');
    goOn();
  };

  return (
    <SidePanel
      modal={!beside}
      onClose={closeAssistant}
      first={beside ? input : undefined}
      returnFocusTo={opener}
      style={room}
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-canvas data-[state=open]:animate-rise-in md:max-lg:left-auto md:max-lg:w-[460px] md:max-lg:rounded-l-xl md:max-lg:shadow-float lg:inset-auto lg:right-5 lg:bottom-5 lg:h-[min(760px,calc(100dvh-104px))] lg:w-[420px] lg:rounded-xl lg:border lg:border-line-strong lg:shadow-float"
    >
      <header className="flex items-center gap-3 bg-midnight py-3 pr-2 pl-4 text-on-midnight max-lg:pt-[max(0.75rem,env(safe-area-inset-top))] max-lg:pb-10">
        <AssistantMark className="size-8 shrink-0" />
        <div className="min-w-0 flex-1">
          <SidePanelTitle className="truncate text-[17px] leading-6 font-medium">
            <BrandText name={a.bot} text={a.name} inverse />
          </SidePanelTitle>
          <p
            className={cn(
              'truncate text-sm text-on-midnight-muted',
              messages.length > 0 && 'max-[374px]:hidden',
            )}
          >
            {a.about}
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            aria-label={a.again}
            title={a.again}
            onClick={() => {
              startOver();
              goOn();
            }}
            className="grid size-11 place-items-center rounded-full hover:bg-canvas/15"
          >
            <RotateCcw aria-hidden="true" className="size-5" strokeWidth={1.75} />
          </button>
        )}
        <SidePanelClose
          aria-label={a.close}
          className="grid size-11 place-items-center rounded-full hover:bg-canvas/15"
        >
          <X aria-hidden="true" className="size-5" strokeWidth={1.75} />
        </SidePanelClose>
      </header>

      <Conversation
        log={log}
        locale={locale}
        text={text}
        listing={listing}
        onAsk={(question) => {
          put(question);
          // The suggestion that was pressed is gone.
          goOn();
        }}
        onRetry={() => void send(options()).then(follow)}
        onLeave={leave}
      />

      <form
        onSubmit={submit}
        className={cn(
          'border-t border-line bg-surface px-3 pt-3',
          room ? 'pb-3' : 'pb-[max(0.75rem,env(safe-area-inset-bottom))]',
        )}
      >
        <div className="flex items-end gap-2 rounded-lg border border-line-strong bg-surface py-1 pr-1 pl-4 focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-navy">
          <textarea
            ref={input}
            rows={1}
            value={draft}
            maxLength={assistantLimits.question}
            enterKeyHint="send"
            aria-label={a.input}
            placeholder={a.input}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
              event.preventDefault();
              submit();
            }}
            className="field-sizing-content max-h-28 min-h-11 flex-1 resize-none bg-transparent py-2.5 text-[16px] leading-6 outline-none placeholder:text-muted"
          />
          <button
            type="submit"
            aria-label={a.send}
            disabled={!draft.trim() || waiting}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-navy text-canvas hover:bg-ink disabled:bg-subtle disabled:text-muted"
          >
            <ArrowUp aria-hidden="true" className="size-5" strokeWidth={2} />
          </button>
        </div>
        <p className="mt-2 px-1 text-[13px] leading-snug text-muted">
          {model ? a.modelNote : a.note}{' '}
          <Link
            href={`/${locale}/privacy`}
            onClick={leave}
            className="relative text-navy underline underline-offset-2 max-lg:after:absolute max-lg:after:-inset-x-2 max-lg:after:-top-2 max-lg:after:-bottom-4"
          >
            {a.modelMore}
          </Link>
        </p>
      </form>
    </SidePanel>
  );
}

/** Whether an outside model words the answers. Told as such until the server says it does not. */
function useModel(): boolean {
  const [model, setModel] = useState(true);
  useEffect(() => {
    let mounted = true;
    void import('./ask-api')
      .then((api) => api.aboutAssistant())
      .then(
        (about) => mounted && setModel(about.model),
        () => undefined,
      );
    return () => {
      mounted = false;
    };
  }, []);
  return model;
}
