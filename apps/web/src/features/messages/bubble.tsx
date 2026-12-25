import type { Message } from '@renthome/contracts';
import { TriangleAlert } from 'lucide-react';
import { formatDhakaTime } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { cn } from '@renthome/ui/cn';
import type { Dictionary } from '@/i18n/dictionary';

/** One message. A received one that asks for money, a code or a link says what to watch for. */
export function Bubble({
  message,
  locale,
  t,
  note,
}: {
  message: Pick<Message, 'text' | 'mine' | 'at' | 'warnings'>;
  locale: Locale;
  t: Dictionary['messages'];
  /** Replaces the time: sending, or not sent. */
  note?: React.ReactNode;
}) {
  const { mine } = message;
  return (
    <li className={cn('flex flex-col', mine ? 'items-end' : 'items-start')}>
      <p
        className={cn(
          'max-w-[min(34rem,85%)] rounded-lg px-4 py-2.5 text-[15px] wrap-anywhere whitespace-pre-wrap',
          mine ? 'rounded-br-xs bg-navy text-canvas' : 'rounded-bl-xs bg-tint-sky text-ink',
        )}
      >
        {message.text}
      </p>
      {message.warnings.map((kind) => (
        <p
          key={kind}
          className="mt-1.5 flex max-w-[min(34rem,85%)] items-start gap-2 text-sm text-accent"
        >
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.7} />
          {t.warnings[kind]}
        </p>
      ))}
      <p className="mt-1 text-xs text-muted">
        {note ?? <time dateTime={message.at}>{formatDhakaTime(new Date(message.at), locale)}</time>}
      </p>
    </li>
  );
}
