'use client';

import { useCallback, useState } from 'react';
import { staffActions, type StaffAction, type StaffLog } from '@findspace/contracts';
import { History } from 'lucide-react';
import { fill, formatTaka } from '@findspace/i18n/format';
import { cn } from '@findspace/ui/cn';
import { Segmented, WorkspaceHead } from '@/features/workspace/shared';
import { fetchLog, fetchSignIns } from './desk-api';
import type { ConsoleData, SectionProps } from './desk-props';
import { Events, When } from './events';
import { ByDay } from './by-day';
import { Loaded, More, Nothing } from './loaded';
import { address, go } from './route';
import { usePages } from './use-fetched';

/** What our team did, and who signed in. Read only: the database refuses changes too. */
export function LogSection({ data, path }: SectionProps) {
  const { d } = data;
  const words = d.logView;
  const signIns = path[0] === 'sign-ins';
  const [action, setAction] = useState<StaffAction | null>(null);
  return (
    <>
      <WorkspaceHead
        title={signIns ? words.signInsTitle : words.title}
        lede={signIns ? words.signInsLede : words.lede}
      />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Segmented
          label={d.views}
          value={signIns ? 'sign-ins' : 'work'}
          onChange={(next) => (next === 'sign-ins' ? go('log', next) : go('log'))}
          options={[
            { id: 'work', label: words.work },
            { id: 'sign-ins', label: words.signIns },
          ]}
        />
        {!signIns && (
          <select
            aria-label={words.filter}
            className="ui-input sm:max-w-xs"
            value={action ?? ''}
            onChange={({ target }) =>
              setAction(staffActions.find((one) => one === target.value) ?? null)
            }
          >
            <option value="">{words.all}</option>
            {staffActions.map((one) => (
              <option key={one} value={one}>
                {words.actions[one]}
              </option>
            ))}
          </select>
        )}
      </div>
      {signIns ? <SignInLog data={data} /> : <WorkLog action={action} data={data} />}
    </>
  );
}

function SignInLog({ data }: { data: ConsoleData }) {
  const { d } = data;
  const pages = usePages(
    useCallback(
      (from: number | null) =>
        fetchSignIns(from).then(({ events, next }) => ({ rows: events, next })),
      [],
    ),
  );
  return (
    <Loaded from={pages} d={d} className="h-96">
      {({ rows, next }) => (
        <>
          <ByDay rows={rows} data={data}>
            {(its) => <Events events={its} data={data} />}
          </ByDay>
          <More
            d={d}
            next={next}
            busy={pages.busy}
            onMore={() => void pages.more()}
            label={d.older}
          />
        </>
      )}
    </Loaded>
  );
}

function WorkLog({ action, data }: { action: StaffAction | null; data: ConsoleData }) {
  const { d } = data;
  const words = d.logView;
  const pages = usePages(
    useCallback(
      (from: number | null) =>
        fetchLog(action, from).then(({ entries, next }) => ({ rows: entries, next })),
      [action],
    ),
  );
  return (
    <Loaded from={pages} d={d} className="h-96">
      {({ rows, next }) =>
        rows.length === 0 ? (
          <Nothing icon={History}>{words.none}</Nothing>
        ) : (
          <>
            <ByDay rows={rows} data={data}>
              {(its) => (
                <ul className="divide-y divide-line">
                  {its.map((entry) => (
                    <Line key={entry.id} entry={entry} data={data} />
                  ))}
                </ul>
              )}
            </ByDay>
            <More
              d={d}
              next={next}
              busy={pages.busy}
              onMore={() => void pages.more()}
              label={d.older}
            />
          </>
        )
      }
    </Loaded>
  );
}

type Entry = StaffLog['entries'][number];

/** Maroon for what took something away from someone; the rest is routine. */
const marked: readonly StaffAction[] = ['place_taken_down', 'person_suspended'];

function Line({ entry, data }: { entry: Entry; data: ConsoleData }) {
  const { d, locale } = data;
  const where = targetAddress(entry);
  const note = noteText(entry, data);
  return (
    <li className="grid gap-x-6 gap-y-0.5 py-3.5 text-[15px] max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:items-baseline sm:grid-cols-[6rem_minmax(0,14rem)_minmax(0,1fr)]">
      <When at={entry.at} locale={locale} />
      <p className="truncate font-medium text-ink">
        {entry.actorName ?? (entry.actor ? d.common.gone : d.common.server)}
      </p>
      <div className="min-w-0 max-sm:col-span-full">
        <p className="text-ink">
          <span className={cn(marked.includes(entry.action) && 'text-accent')}>
            {d.logView.actions[entry.action]}
          </span>{' '}
          {where ? (
            <a
              href={where}
              className="relative whitespace-nowrap text-navy underline underline-offset-4 after:absolute after:-inset-x-2 after:-inset-y-3.5 lg:whitespace-normal"
            >
              {entry.targetName ?? entry.target}
            </a>
          ) : (
            <span className="text-muted">{entry.target}</span>
          )}
        </p>
        {note && <p className="wrap-anywhere text-muted">{note}</p>}
      </div>
    </li>
  );
}

/** Where the thing acted on can be opened. */
function targetAddress({ action, target }: Entry): string | null {
  if (action.startsWith('place_')) return address('places', 'all', target);
  if (/^(person_|second_|contact_|role_|story_)/.test(action)) return address('people', target);
  return null;
}

/** The note in the reader's language where the log keeps a code: a role, a check or an amount. */
function noteText({ action, note }: Entry, { d, locale, unitText }: ConsoleData): string {
  if (action === 'role_changed')
    return (d.peopleView.roles as Record<string, string>)[note] ?? note;
  const [code = '', second = '', ...rest] = note.split(' ');
  if (action === 'place_checked') {
    const check = (unitText.checkNames as Record<string, string>)[code] ?? code;
    return second ? fill(d.logView.takenBack, { check }) : check;
  }
  if (action === 'money_recorded') {
    const way = code === 'income' ? d.moneyView.income : d.moneyView.expense;
    return [way, formatTaka(Number(second), locale), rest.join(' ')].filter(Boolean).join(' · ');
  }
  return note;
}
