import type { Message } from '@findspace/contracts';
import { TriangleAlert } from 'lucide-react';
import { formatDhakaTime } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { cn } from '@findspace/ui/cn';
import type { Dictionary } from '@/i18n/dictionary';
import { VisitCard, type VisitActions } from './visit-card';

/** One message. A received one that asks for money, a code or a link says what to watch for. */
export function Bubble({
  message,
  locale,
  t,
  note,
  seen = false,
  portrait,
  actions,
  now,
}: {
  message: Omit<Message, 'id'> & { id?: number };
  locale: Locale;
  t: Dictionary['messages'];
  /** Replaces the time: sending, or not sent. */
  note?: React.ReactNode;
  /** The sender's picture beside a received message; left out when the one before is theirs too. */
  portrait?: React.ReactNode;
  /** The other person has read it. */
  seen?: boolean;
  actions?: VisitActions | undefined;
  now: number;
}) {
  const { mine, visit, id = 0 } = message;
  return (
    <li className={cn('relative flex flex-col', mine ? 'items-end' : 'items-start pl-11')}>
      {portrait && <span className="absolute top-0 left-0 size-8.5 text-sm">{portrait}</span>}
      {visit ? (
        <VisitCard
          message={{ id, mine }}
          visit={visit}
          actions={actions}
          now={now}
          locale={locale}
          t={t.visit}
        />
      ) : (
        <p
          className={cn(
            'max-w-[min(34rem,85%)] rounded-lg px-4 py-2.5 text-[15px] wrap-anywhere whitespace-pre-wrap',
            mine
              ? 'rounded-br-xs bg-linear-135 from-navy to-midnight-2 text-canvas'
              : 'rounded-tl-xs bg-surface text-ink shadow-rest',
          )}
        >
          {message.text}
        </p>
      )}
      {message.warnings.map((kind) => (
        <p
          key={kind}
          className="mt-1.5 flex max-w-[min(34rem,85%)] items-start gap-2 text-sm text-accent"
        >
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.7} />
          {t.warnings[kind]}
        </p>
      ))}
      <p className="mt-1 text-xs text-muted tabular-nums">
        {note ?? <time dateTime={message.at}>{formatDhakaTime(new Date(message.at), locale)}</time>}
        {seen && ` · ${t.seen}`}
      </p>
    </li>
  );
}
