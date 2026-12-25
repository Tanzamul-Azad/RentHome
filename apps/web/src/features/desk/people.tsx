'use client';

import { useCallback, useState } from 'react';
import { personGroups, type Person, type PersonGroup } from '@renthome/contracts';
import { ChevronRight } from 'lucide-react';
import { fill, formatNumber, formatShortDate } from '@renthome/i18n/format';
import { ProfileAvatar } from '@/components/profile-avatar';
import { Segmented, WorkspaceHead } from '@/features/workspace/shared';
import { searchPeople } from './desk-api';
import type { ConsoleData, SectionProps } from './desk-props';
import { Loaded, More } from './loaded';
import { PersonCase } from './person-case';
import { personName, PersonTags } from './person-name';
import { address } from './route';
import { SearchBox } from './search-box';
import { usePages, useSettled } from './use-fetched';

/** Everyone with an account: find one, see how they stand, and help or stop them. */
export function PeopleSection(props: SectionProps) {
  const { data, path } = props;
  const { d, locale } = data;
  const words = d.peopleView;
  const chosen = path[0];
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<PersonGroup>('all');
  const settled = useSettled(query.trim());
  const pages = usePages(
    useCallback(
      async (from: number | null) => {
        const { people, total } = await searchPeople(settled, group, from ?? 0);
        const shown = (from ?? 0) + people.length;
        return { rows: people, total, next: shown < total ? shown : null };
      },
      [settled, group],
    ),
  );
  if (chosen)
    return <PersonCase key={chosen} id={chosen} section={props} onChanged={pages.reload} />;

  const number = (n: number) => formatNumber(n, locale);
  return (
    <>
      <WorkspaceHead title={words.title} lede={words.lede} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmented<PersonGroup>
          label={d.views}
          value={group}
          onChange={setGroup}
          options={personGroups.map((id) => ({ id, label: words.group[id] }))}
        />
        <div className="w-full lg:max-w-sm">
          <SearchBox label={words.search} clear={d.clear} value={query} onChange={setQuery} />
        </div>
      </div>
      <Loaded from={pages} d={d} className="h-96">
        {({ rows, next, total = 0 }) =>
          rows.length === 0 ? (
            <p role="status" className="py-6 text-lg text-muted">
              {words.none}
            </p>
          ) : (
            <>
              <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line-strong bg-surface">
                {rows.map((person) => (
                  <Row key={person.id} person={person} data={data} />
                ))}
              </ul>
              <More
                d={d}
                showing={
                  total === 1
                    ? words.countOne
                    : fill(d.common.showing, { n: number(rows.length), total: number(total) })
                }
                next={next}
                busy={pages.busy}
                onMore={() => void pages.more()}
              />
            </>
          )
        }
      </Loaded>
    </>
  );
}

function Row({ person, data: { d, locale } }: { person: Person; data: ConsoleData }) {
  const words = d.peopleView;
  return (
    <li>
      <a
        href={address('people', person.id)}
        className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 px-4 py-3.5 text-[15px] -outline-offset-2 hover:bg-subtle md:gap-x-6 md:px-5 md:max-lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto_auto] lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,0.9fr)_8.5rem_1.25rem]"
      >
        <span className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 max-md:contents">
          <span className="size-10 shrink-0 max-md:row-span-3 max-md:self-start">
            <ProfileAvatar name={person.firstName} />
          </span>
          <span className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 md:contents">
            <span className="min-w-0 truncate font-medium text-ink">{personName(person, d)}</span>
            <PersonTags person={person} d={d} />
          </span>
        </span>
        <span className="text-muted max-md:col-start-2">
          {person.intent ? words.intent[person.intent] : words.noIntent}
        </span>
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 max-md:col-start-2 md:contents">
          <span className="truncate text-muted tabular-nums">
            {person.phoneMasked ?? person.emailMasked}
          </span>
          <span className="text-sm text-muted">
            {fill(words.since, { date: formatShortDate(new Date(person.since), locale) })}
          </span>
        </span>
        <ChevronRight
          aria-hidden="true"
          className="size-5 text-muted group-hover:text-navy max-md:col-start-3 max-md:row-span-3 max-md:row-start-1"
          strokeWidth={1.6}
        />
      </a>
    </li>
  );
}
