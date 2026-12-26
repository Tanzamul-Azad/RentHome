'use client';

import { useState, type ReactNode } from 'react';
import type { AvailabilityAction, Conversation, ListerPlace } from '@findspace/contracts';
import { Building2, MessageCircle, ShieldCheck } from 'lucide-react';
import { fill, formatNumber, formatShortDate } from '@findspace/i18n/format';
import { cn } from '@findspace/ui/cn';
import { EditPlaceLink } from '@/features/list/edit-place-link';
import { StartButton } from '@/features/list/start-button';
import { ListingPhoto } from '@/features/listing/listing-photo';
import { Permissions } from './permissions';
import { ChecksTable } from './checks-table';
import { PlaceCard } from './place-card';
import { leavesSearch, needsOwner, placeState, type PlaceState } from './place-state';
import { ProCard } from './pro-card';
import { SetupGuide, type Step } from './setup-guide';
import { Segmented, Shell, primary, secondary } from './shared';
import { toUnit, type Unit } from './unit';
import { usePreview } from './use-preview';
import type { WorkspaceProps } from './workspace-page';

const filters = ['all', 'live', 'needs', 'review', 'rented'] as const;
type Filter = (typeof filters)[number];
type Tab = 'listings' | 'verification';
type Item = { place: ListerPlace; row: Unit; state: PlaceState };
// 'guide' hides the setup guide and 'notify' asks to hear about Owner Pro; both stay on this device.
type Preference = { id: string; action: 'guide' | 'notify'; at: number };
function valid(c: unknown): c is Preference {
  return (
    !!c &&
    typeof c === 'object' &&
    'id' in c &&
    typeof c.id === 'string' &&
    'action' in c &&
    (c.action === 'guide' || c.action === 'notify') &&
    'at' in c &&
    typeof c.at === 'number'
  );
}

/** The most pressing first: what the owner must answer, what renters see, then the rest. */
const order: Record<PlaceState, number> = {
  hidden: 0,
  sentBack: 0,
  draft: 1,
  live: 2,
  review: 3,
  rented: 4,
};

/** What happened to an availability change: saved, overtaken by a newer version, or not saved. */
export type ChangeResult = 'saved' | 'conflict' | 'failed';

export function Owner(
  props: WorkspaceProps & {
    resume: string;
    places: ListerPlace[];
    /** Every conversation of this person; the ones as a renter are left out here. */
    conversations: Conversation[];
    onChange: (place: ListerPlace, action: AvailabilityAction) => Promise<ChangeResult>;
  },
) {
  const { t, locale, now } = props;
  const [tab, setTab] = useState<Tab>('listings');
  const [filter, setFilter] = useState<Filter>('all');
  const [busy, setBusy] = useState<string>();
  const [notice, setNotice] = useState<ChangeResult>();
  const { items: preferences, save, memory } = usePreview('host', valid);
  const number = (n: number) => formatNumber(n, locale);

  const items: Item[] = props.places
    .map((place) => ({
      place,
      row: toUnit(place, locale, props.unitText),
      state: placeState(place, now),
    }))
    .sort((a, b) => order[a.state] - order[b.state]);
  const inFilter = (key: Filter) =>
    items.filter(
      ({ state }) => key === 'all' || (key === 'needs' ? needsOwner(state) : state === key),
    );

  async function update(place: ListerPlace, action: AvailabilityAction) {
    if (busy) return;
    setBusy(place.id);
    setNotice(await props.onChange(place, action));
    setBusy(undefined);
  }

  function actions({ place, state }: Item): ReactNode {
    if (state === 'draft' || state === 'sentBack')
      return (
        <EditPlaceLink place={place} locale={locale} className={primary}>
          {state === 'draft' ? t.finish : t.change}
        </EditPlaceLink>
      );
    if (state === 'review') return null;
    const working = busy === place.id;
    return (
      <>
        <button
          type="button"
          className={primary}
          disabled={working}
          onClick={() => void update(place, state === 'rented' ? 'reopen' : 'confirm')}
        >
          {state === 'rented' ? t.reopen : t.confirm}
        </button>
        {state !== 'rented' && (
          <button
            type="button"
            className={secondary}
            disabled={working}
            onClick={() => void update(place, 'rented')}
          >
            {t.rent}
          </button>
        )}
      </>
    );
  }

  const passed = (kind: Unit['checks'][number]['kind']) =>
    items.some(({ row }) => row.checks.some((check) => check.kind === kind && check.date));
  const openChecks = (label: string) => (
    <button type="button" className={primary} onClick={() => setTab('verification')}>
      {label}
    </button>
  );
  const steps: Step[] = [
    {
      id: 'add',
      done: items.length > 0,
      go: <StartButton locale={locale} start={t.steps.add.go} resume={props.resume} />,
    },
    { id: 'permission', done: passed('owner_permission'), go: openChecks(t.steps.permission.go) },
    { id: 'visit', done: passed('site_visit'), go: openChecks(t.steps.visit.go) },
  ];
  const guideHidden = preferences.some((c) => c.action === 'guide');
  const notified = preferences.some((c) => c.action === 'notify');
  const remember = (action: 'guide' | 'notify', on: boolean) =>
    save(
      on
        ? [{ id: action, action, at: Date.now() }, ...preferences]
        : preferences.filter((c) => c.action !== action),
    );

  const questions = props.conversations.filter(({ role }) => role === 'lister');
  const status = statusLine(items, props);
  const wide = items.length <= 2;
  const shown = inFilter(filter);

  return (
    <Shell<Tab>
      data={props}
      name={t.owner}
      memory={memory}
      active={tab}
      select={(id) => {
        setTab(id);
        setFilter('all');
      }}
      nav={[
        {
          id: 'listings',
          icon: Building2,
          label: t.listings,
          count: items.filter(({ state }) => state === 'hidden' || state === 'sentBack').length,
        },
        { id: 'verification', icon: ShieldCheck, label: t.verification },
      ]}
      links={[
        {
          href: `/${locale}/messages`,
          icon: MessageCircle,
          label: t.messages,
          count: questions.filter(({ unread }) => unread > 0).length,
        },
      ]}
      action={
        items.length > 0 && (
          <StartButton locale={locale} start={t.add} resume={props.resume} className={secondary} />
        )
      }
      title={tab === 'listings' ? status.title : undefined}
      lede={tab === 'listings' ? status.next : t.checksLede}
    >
      <Permissions {...props} />
      {notice && (
        <p
          role={notice === 'saved' ? 'status' : 'alert'}
          className={cn(
            'sticky top-16 z-10 mb-4 flex min-h-11 items-center rounded-sm px-4 shadow-float max-md:py-2 md:top-[4.5rem]',
            notice === 'saved'
              ? 'bg-midnight text-on-midnight'
              : // Phones: a hairline keeps the notice apart from the yellow card it slides over.
                'bg-sun-soft text-accent max-md:ring-1 max-md:ring-accent/25',
          )}
        >
          {notice === 'saved' ? t.updated : notice === 'conflict' ? t.conflict : t.actionFailed}
        </p>
      )}
      {tab === 'listings' && (
        <>
          {items.length === 0 ? (
            <FirstPlace t={t}>
              <StartButton locale={locale} start={t.steps.add.go} resume={props.resume} />
            </FirstPlace>
          ) : (
            !guideHidden && (
              <SetupGuide
                steps={steps}
                t={t}
                locale={locale}
                onHide={() => remember('guide', true)}
              />
            )
          )}
          {items.length > 3 && (
            <div className="mb-5">
              <Segmented
                label={t.listings}
                options={filters
                  .map((id) => ({ id, label: t[id], count: inFilter(id).length }))
                  .filter((option) => option.count > 0)
                  .map((option) => ({ ...option, count: number(option.count) }))}
                value={shown.length > 0 ? filter : 'all'}
                onChange={setFilter}
              />
            </div>
          )}
          <div className={cn('grid gap-5', !wide && 'md:grid-cols-2 2xl:grid-cols-3')}>
            {(shown.length > 0 ? shown : items).map((item, i) => (
              <PlaceCard
                key={item.place.id}
                {...item}
                index={i}
                wide={wide}
                question={questions.find((q) => q.place.id === item.place.id && q.unread > 0)}
                data={props}
                actions={actions(item)}
              />
            ))}
          </div>
          <ProCard t={t} notified={notified} onNotify={() => remember('notify', !notified)} />
        </>
      )}
      {tab === 'verification' &&
        (items.length > 0 ? (
          <ChecksTable rows={items.map(({ row }) => row)} t={t} />
        ) : (
          <p className="text-muted">{t.noPlaces}</p>
        ))}
    </Shell>
  );
}

/** The page's heading: where the owner's places stand, in a sentence, and what comes next. */
function statusLine(items: Item[], { t, locale }: WorkspaceProps) {
  const count = (states: PlaceState[]) =>
    items.filter(({ state }) => states.includes(state)).length;
  const say = (n: number, one: string, many: string) =>
    n === 1 ? one : fill(many, { n: formatNumber(n, locale) });
  const s = t.status;
  const asked = count(['hidden', 'sentBack']);
  if (asked) return { title: say(asked, s.askOne, s.askMany), next: s.askNext };
  const live = items.filter(({ state }) => state === 'live');
  // The place whose confirmation runs out first.
  const first = live
    .map(({ place, row }) => ({ name: row.name, until: leavesSearch(place.confirmedAt ?? '') }))
    .sort((a, b) => a.until - b.until)[0];
  if (first)
    return {
      title: say(live.length, s.liveOne, s.liveMany),
      next: fill(s.liveNext, {
        place: first.name,
        date: formatShortDate(new Date(first.until), locale),
      }),
    };
  if (count(['review']))
    return { title: say(count(['review']), s.teamOne, s.teamMany), next: s.teamNext };
  if (count(['draft']))
    return { title: say(count(['draft']), s.draftOne, s.draftMany), next: s.draftNext };
  if (items.length) return { title: s.none, next: s.noneNext };
  return { title: t.steps.add.title, next: t.steps.add.body };
}

/** Nothing listed yet: what to have at hand, so the form takes minutes. */
function FirstPlace({ t, children }: { t: WorkspaceProps['t']; children: ReactNode }) {
  return (
    <section
      aria-labelledby="first-place"
      className="grid overflow-hidden rounded-lg border border-line-strong bg-surface md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
    >
      <div className="relative aspect-[16/9] md:aspect-auto">
        <ListingPhoto
          src="/sample/photo-1722607760671-0b3555fe53eb.webp"
          alt=""
          unavailable=""
          sizes="(min-width: 768px) 45vw, 100vw"
        />
      </div>
      <div className="p-5 md:p-8">
        <h2 id="first-place" className="text-2xl tracking-tight text-ink">
          {t.first.title}
        </h2>
        <ul className="mt-4 divide-y divide-line text-[15px] text-ink">
          {t.first.items.map((item) => (
            <li key={item} className="py-3">
              {item}
            </li>
          ))}
        </ul>
        <div className="mt-6">{children}</div>
      </div>
    </section>
  );
}
