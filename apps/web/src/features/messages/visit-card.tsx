import type { Message } from '@findspace/contracts';
import { CalendarCheck, CalendarClock, CalendarX } from 'lucide-react';
import type { Locale } from '@findspace/i18n/locales';
import { Button } from '@findspace/ui/button';
import { cn } from '@findspace/ui/cn';
import type { Dictionary } from '@/i18n/dictionary';
import { visitLine, visitTime } from './visit-words';

export type VisitAnswer = 'agreed' | 'declined' | 'cancelled';

export interface VisitActions {
  busy: boolean;
  answer: (message: number, state: VisitAnswer) => void;
  another: () => void;
}

/** A visit in the conversation: the suggested time with its answer buttons, or the answer itself. */
export function VisitCard({
  message,
  visit,
  actions,
  now,
  locale,
  t,
}: {
  message: Pick<Message, 'id' | 'mine'>;
  visit: NonNullable<Message['visit']>;
  /** Missing where nobody can answer any more: a blocked conversation or a deleted account. */
  actions: VisitActions | undefined;
  now: number;
  locale: Locale;
  t: Dictionary['messages']['visit'];
}) {
  const { mine, id } = message;
  const at = new Date(visit.at);
  if (visit.answer) {
    return (
      <p className="flex max-w-[min(34rem,85%)] items-start gap-2 rounded-lg border border-line-strong bg-surface px-4 py-2.5 text-[15px] text-ink">
        {visit.state === 'agreed' ? (
          <CalendarCheck aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-fresh-ink" />
        ) : (
          <CalendarX aria-hidden="true" className="mt-0.5 size-4.5 shrink-0 text-muted" />
        )}
        {visitLine({ mine, visit }, t, locale)}
      </p>
    );
  }
  const coming = at.getTime() > now;
  const waiting = visit.state === 'asked' && coming;
  const live = waiting || (visit.state === 'agreed' && coming);
  return (
    <div
      className={cn(
        'w-[min(22rem,92%)] overflow-hidden rounded-lg border border-line-strong bg-surface',
        !live && 'text-muted',
      )}
    >
      <div className={cn('flex items-center gap-3 px-4 py-3', live ? 'bg-sun-soft' : 'bg-subtle')}>
        <CalendarClock aria-hidden="true" className="size-6 shrink-0" strokeWidth={1.5} />
        <div>
          <p className="text-[13px]">{t.title}</p>
          <p className="text-[17px] leading-snug font-medium tabular-nums">
            {visitTime(at, locale)}
          </p>
        </div>
      </div>
      <div className="px-4 py-3">
        <p className="text-sm">
          {visit.state === 'asked' && !coming
            ? t.over
            : waiting && !mine
              ? t.yourTurn
              : t.state[visit.state]}
        </p>
        {live && actions && (
          <div className="mt-2.5 flex flex-wrap gap-2">
            {waiting && !mine && (
              <Button
                size="md"
                className="flex-1"
                loading={actions.busy}
                onClick={() => actions.answer(id, 'agreed')}
              >
                {t.agree}
              </Button>
            )}
            <Button size="md" variant="secondary" className="flex-1" onClick={actions.another}>
              {t.another}
            </Button>
            <Button
              size="md"
              variant="quiet"
              className="flex-1"
              onClick={() => actions.answer(id, waiting && !mine ? 'declined' : 'cancelled')}
            >
              {waiting && !mine ? t.decline : t.cancel}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
