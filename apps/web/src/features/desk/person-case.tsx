'use client';

import { useCallback, useState } from 'react';
import {
  staffRoles,
  type PersonContact,
  type PersonDetail,
  type StaffRole,
} from '@findspace/contracts';
import { fill, formatNumber, formatShortDate } from '@findspace/i18n/format';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@findspace/ui/cn';
import { Button } from '@findspace/ui/button';
import { Field } from '@findspace/ui/field';
import { useSession } from '@/features/auth/session';
import { ProfileAvatar } from '@/components/profile-avatar';
import { primary, secondary } from '@/features/workspace/shared';
import { Ask } from './ask';
import { fetchPerson, revealContact, searchPlaces, setAccess, setRole } from './desk-api';
import type { ConsoleData, SectionProps } from './desk-props';
import { Events } from './events';
import { Loaded, More } from './loaded';
import { personName, PersonTags } from './person-name';
import { PlaceRows } from './places-all';
import { address } from './route';
import { useFetched, usePages } from './use-fetched';

const panel = 'rounded-lg border border-line-strong bg-surface p-5 md:p-7';

/** One account: who they are to us, how to reach them, their places, and their access. */
export function PersonCase({
  id,
  section: { data, say },
  onChanged,
}: {
  id: string;
  section: SectionProps;
  onChanged: () => void;
}) {
  const { d, locale } = data;
  const words = d.peopleView;
  const person = useFetched(useCallback(() => fetchPerson(id), [id]));
  const changed = (next: PersonDetail, text: string) => {
    person.change(() => next);
    say({ ok: true, text });
    onChanged();
  };
  return (
    <>
      <a href={address('people')} className={cn(secondary, 'mb-6 gap-2')}>
        <ArrowLeft aria-hidden="true" className="size-4.5" strokeWidth={1.7} />
        {words.backToAll}
      </a>
      <Loaded from={person} d={d} className="h-[32rem]">
        {(one) => {
          const about = [
            one.intent ? words.intent[one.intent] : words.noIntent,
            one.occupation && data.occupation[one.occupation],
          ];
          return (
            <article>
              <div className="mb-8 flex items-start gap-4 md:gap-6">
                <span className="size-14 shrink-0 rounded-full border border-line-strong text-2xl md:size-20 md:text-3xl">
                  <ProfileAvatar name={one.firstName} />
                </span>
                <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                  <h1 className="text-[2rem] leading-tight tracking-[-0.03em] wrap-anywhere text-ink sm:text-[2.75rem]">
                    {one.erased ? d.common.gone : personName(one, d)}
                  </h1>
                  {!one.erased && <PersonTags person={one} d={d} />}
                  <p className="w-full text-muted">
                    {one.erased ? (
                      words.erased
                    ) : (
                      <>
                        {about.filter(Boolean).join(' · ')}
                        <span className="max-md:hidden"> · </span>
                        <span className="max-md:block">
                          {fill(words.since, {
                            date: formatShortDate(new Date(one.since), locale),
                          })}
                        </span>
                      </>
                    )}
                  </p>
                  <p className="w-full text-sm text-muted">{one.id}</p>
                </div>
              </div>
              <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <div className="grid min-w-0 gap-4">
                  <PersonPlaces id={id} data={data} />
                  <section aria-labelledby="history" className={panel}>
                    <h2 id="history" className="mb-3 text-lg text-ink">
                      {words.history}
                    </h2>
                    {one.history.length === 0 ? (
                      <p className="text-muted">{words.noHistory}</p>
                    ) : (
                      <Events events={one.history} data={data} />
                    )}
                  </section>
                </div>
                {!one.erased && (
                  <div className="grid min-w-0 gap-4 max-xl:order-first">
                    <Contact
                      person={one}
                      data={data}
                      onFailed={() => say({ ok: false, text: d.problems.failed })}
                    />
                    <Access person={one} data={data} onChanged={changed} />
                    {one.mayChangeRole && (
                      <Role person={one} data={data} onChanged={changed} say={say} />
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        }}
      </Loaded>
    </>
  );
}

/** Masked until asked for; the API writes every look in the log. */
function Contact({
  person,
  data: { d },
  onFailed,
}: {
  person: PersonDetail;
  data: ConsoleData;
  onFailed: () => void;
}) {
  const words = d.peopleView;
  const [full, setFull] = useState<PersonContact>();
  const [busy, setBusy] = useState(false);
  const { phoneMasked, emailMasked } = person;
  const rows = [
    {
      label: words.phone,
      value: full ? full.phone : phoneMasked,
      href: full?.phone && `tel:${full.phone}`,
    },
    {
      label: words.email,
      value: full ? full.email : emailMasked,
      href: full?.email && `mailto:${full.email}`,
    },
  ];
  return (
    <section aria-labelledby="contact" className={panel}>
      <h2 id="contact" className="mb-3 text-lg text-ink">
        {words.contact}
      </h2>
      <dl className="grid gap-x-8 gap-y-3 max-xl:sm:grid-cols-2">
        {rows.map(({ label, value, href }) => (
          <div key={label}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="wrap-anywhere text-ink tabular-nums">
              {href ? (
                <a href={href} className="text-navy underline underline-offset-4">
                  {value}
                </a>
              ) : (
                (value ?? words.notGiven)
              )}
            </dd>
          </div>
        ))}
      </dl>
      {person.google && <p className="mt-2 text-sm text-muted">{words.google}</p>}
      {!full && (phoneMasked ?? emailMasked) && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="button"
            className={secondary}
            disabled={busy}
            onClick={() => {
              setBusy(true);
              revealContact(person.id)
                .then(setFull, onFailed)
                .finally(() => setBusy(false));
            }}
          >
            {words.reveal}
          </button>
          <p className="text-sm text-muted">{words.revealNote}</p>
        </div>
      )}
    </section>
  );
}

function PersonPlaces({ id, data }: { id: string; data: ConsoleData }) {
  const { d, locale } = data;
  const pages = usePages(
    useCallback(
      async (from: number | null) => {
        const { places, total } = await searchPlaces(
          { query: '', state: null, lister: id },
          from ?? 0,
        );
        const shown = (from ?? 0) + places.length;
        return { rows: places, total, next: shown < total ? shown : null };
      },
      [id],
    ),
  );
  const number = (n: number) => formatNumber(n, locale);
  return (
    <section aria-labelledby="their-places" className={panel}>
      <h2 id="their-places" className="mb-3 text-lg text-ink">
        {d.peopleView.places}
      </h2>
      <Loaded from={pages} d={d} className="h-24">
        {({ rows, next, total = 0 }) =>
          rows.length === 0 ? (
            <p className="text-muted">{d.peopleView.noPlaces}</p>
          ) : (
            <div>
              <PlaceRows places={rows} data={data} owner={false} />
              {next !== null && (
                <More
                  d={d}
                  showing={fill(d.common.showing, { n: number(rows.length), total: number(total) })}
                  next={next}
                  busy={pages.busy}
                  onMore={() => void pages.more()}
                />
              )}
            </div>
          )
        }
      </Loaded>
    </section>
  );
}

type Changed = (next: PersonDetail, text: string) => void;

function Access({
  person,
  data,
  onChanged,
}: {
  person: PersonDetail;
  data: ConsoleData;
  onChanged: Changed;
}) {
  const { d } = data;
  const words = d.peopleView;
  const me = useSession()?.id;
  const [asking, setAsking] = useState(false);
  const { suspended } = person;
  const lede = suspended ? words.restoreLede : words.suspendLede;
  const action = suspended ? words.restore : words.suspend;
  return (
    <section aria-labelledby="access" className={panel}>
      <h2 id="access" className="text-lg text-ink">
        {words.access}
      </h2>
      {person.mayChangeAccess ? (
        <>
          <p className="mt-1 max-w-[60ch] text-muted">{lede}</p>
          <Button
            variant={suspended ? 'secondary' : 'danger'}
            size="md"
            className="mt-4 max-sm:w-full"
            onClick={() => setAsking(true)}
          >
            {action}
          </Button>
        </>
      ) : (
        <p className="mt-1 text-muted">{person.id === me ? words.own : words.staffOnly}</p>
      )}
      {asking && (
        <Ask
          title={action}
          lede={lede}
          label={words.reason}
          hint={words.reasonHint}
          action={action}
          data={data}
          onClose={() => setAsking(false)}
          onSend={async (reason, key) => {
            const next = await setAccess(person.id, { suspended: !suspended, reason }, key);
            setAsking(false);
            onChanged(
              next,
              fill(suspended ? words.restored : words.suspended, { name: personName(person, d) }),
            );
          }}
        />
      )}
    </section>
  );
}

function Role({
  person,
  data: { d, errorPrefix },
  onChanged,
  say,
}: {
  person: PersonDetail;
  data: ConsoleData;
  onChanged: Changed;
  say: SectionProps['say'];
}) {
  const words = d.peopleView;
  const [role, choose] = useState<StaffRole>(person.role);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      const next = await setRole(person.id, role);
      onChanged(
        next,
        fill(words.roleSaved, { name: personName(person, d), role: words.roles[role] }),
      );
    } catch {
      say({ ok: false, text: d.problems.failed });
    }
    setBusy(false);
  };
  return (
    <section className={panel}>
      <Field label={words.role} hint={words.roleHelp[role]} errorPrefix={errorPrefix}>
        {(ids) => (
          <select
            {...ids}
            className="ui-input sm:max-w-xs"
            value={role}
            onChange={({ target }) =>
              choose(staffRoles.find((one) => one === target.value) ?? 'none')
            }
          >
            {staffRoles.map((one) => (
              <option key={one} value={one}>
                {words.roles[one]}
              </option>
            ))}
          </select>
        )}
      </Field>
      {role !== person.role && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="button"
            className={cn(primary, 'max-sm:w-full')}
            disabled={busy}
            onClick={() => void save()}
          >
            {words.saveRole}
          </button>
          <p className="text-sm text-muted">{words.roleNote}</p>
        </div>
      )}
    </section>
  );
}
