import type { AccountEvent } from '@findspace/contracts';
import { fill, formatDhakaTime, formatShortDate } from '@findspace/i18n/format';
import { cn } from '@findspace/ui/cn';
import type { ConsoleData } from './desk-props';
import { address } from './route';

/** When something happened, to the minute: "7 Dec, 11:49 pm", or the time alone under its day.
    Alone, on phones, it ends the row that the name begins. */
export function When({
  at,
  locale,
  dated = false,
}: {
  at: string;
  locale: ConsoleData['locale'];
  dated?: boolean;
}) {
  const date = new Date(at);
  return (
    <time
      dateTime={at}
      className={cn(
        'text-sm text-muted tabular-nums',
        !dated && 'max-sm:col-start-2 max-sm:row-start-1',
      )}
    >
      {dated && `${formatShortDate(date, locale)}, `}
      {formatDhakaTime(date, locale)}
    </time>
  );
}

/** Maroon for what may need a look; the rest is routine. */
const marked: readonly AccountEvent['kind'][] = ['sign_in_failed', 'locked', 'suspended'];

/** Sign-ins and account changes, newest first. With `name`, also whose they are, one day at a time. */
export function Events({
  events,
  data,
}: {
  events: (AccountEvent & { name?: string | null })[];
  data: ConsoleData;
}) {
  const { d, locale } = data;
  const methods: Record<string, string> = d.logView.methods;
  return (
    <ul className="divide-y divide-line">
      {events.map((event) => {
        const method = methods[event.method];
        return (
          <li
            key={event.id}
            className={cn(
              'grid gap-x-6 gap-y-0.5 py-3 text-[15px] text-ink',
              event.name === undefined
                ? 'sm:grid-cols-[10.5rem_minmax(0,1fr)]'
                : 'max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:items-baseline sm:grid-cols-[6rem_minmax(0,14rem)_minmax(0,1fr)]',
            )}
          >
            <When at={event.at} locale={locale} dated={event.name === undefined} />
            {event.name !== undefined && <Who event={event} data={data} />}
            <p className="min-w-0 max-sm:col-span-full">
              <span className={cn(marked.includes(event.kind) && 'text-accent')}>
                {d.event[event.kind]}
              </span>{' '}
              <span className="text-muted">
                {[method && fill(d.logView.by, { method }), event.network]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}

function Who({
  event: { account, name },
  data: { d, sections },
}: {
  event: AccountEvent & { name?: string | null };
  data: ConsoleData;
}) {
  if (!account) return <p className="text-muted">{d.logView.unknown}</p>;
  if (!sections.includes('people')) return <p>{name ?? d.common.gone}</p>;
  return (
    <p className="min-w-0 truncate max-lg:-my-3">
      <a
        href={address('people', account)}
        className="font-medium text-navy underline-offset-4 hover:underline max-lg:block max-lg:truncate max-lg:py-3"
      >
        {name ?? d.common.gone}
      </a>
    </p>
  );
}
