'use client';

import { useEffect, useRef, useState } from 'react';
import type { PilotMeasure, StaffPlace, StaffReport } from '@renthome/contracts';
import { ArrowLeft, Flag, Gauge, History, ListChecks } from 'lucide-react';
import { fill, formatAgo, formatNumber } from '@renthome/i18n/format';
import { cn } from '@renthome/ui/cn';
import { Skeleton } from '@renthome/ui/skeleton';
import { SplitView } from '@/components/split-view';
import { secondary, Shell } from '@/features/workspace/shared';
import { toUnit } from '@/features/workspace/unit';
import { ApiError } from '@/lib/api';
import {
  desk,
  fetchClosedReports,
  fetchDesk,
  fetchPilot,
  type DeskData,
  type Verdict,
} from './desk-api';
import { DeskDecided } from './desk-decided';
import { DeskPilot } from './desk-pilot';
import { DeskPlace } from './desk-place';
import type { DeskProps, Problem } from './desk-props';
import { DeskReport } from './desk-report';
import { glimpseName } from './glimpse-name';
import { QueueList, type QueueItem } from './queue-list';

type Tab = 'places' | 'reports' | 'decided' | 'pilot';
type Notice = { ok: boolean; text: string };

/** Longer lists than this get a search. */
const EASY_TO_SCAN = 5;

const plain = (text: string) => text.normalize().toLowerCase();

/** The review desk over real places and reports: one queue at a time, one decision at a time. */
export function Desk(props: DeskProps & { desk: DeskData }) {
  const { d, locale, now } = props;
  const { places, waiting, reports, open: openReports, decided } = props.desk;
  const [tab, setTab] = useState<Tab>('places');
  const [selected, setSelected] = useState<string>();
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState<Notice>();
  const [closed, setClosed] = useState<StaffReport[]>();
  const [measures, setMeasures] = useState<PilotMeasure[]>();
  const [unread, setUnread] = useState(false);
  const work = useRef<HTMLDivElement>(null);
  const number = (n: number) => formatNumber(n, locale);
  const ago = (at: string) => formatAgo(new Date(at), new Date(now), locale);

  // The record and the measures are read when their section opens, so they are never stale.
  useEffect(() => {
    let live = true;
    const failed = () => live && setUnread(true);
    if (tab === 'decided') fetchClosedReports().then((rows) => live && setClosed(rows), failed);
    if (tab === 'pilot') fetchPilot().then((rows) => live && setMeasures(rows), failed);
    return () => {
      live = false;
    };
  }, [tab]);

  // A confirmation says its piece and leaves; a problem stays until the next action.
  useEffect(() => {
    if (!notice?.ok) return;
    const timer = setTimeout(() => setNotice(undefined), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  const placeItems = places.map((place): QueueItem & { words: string } => {
    const unit = toUnit(place, locale, props.unitText);
    return {
      id: place.id,
      title: unit.name,
      detail: [unit.amount, place.listerName].filter(Boolean).join(' · '),
      when: place.submittedAt ? fill(d.sent, { ago: ago(place.submittedAt) }) : '',
      photo: unit.photos[0]?.url ?? null,
      flag: place.signals.map(({ kind }) => d.flags[kind]).join(' · '),
      words: `${unit.name} ${place.listerName ?? ''} ${place.id}`,
    };
  });
  const reportItems = reports.map((report): QueueItem & { words: string } => {
    const name = glimpseName(report.place, props);
    return {
      id: report.reference,
      title: props.reportReason[report.reason],
      detail: name,
      when: ago(report.createdAt),
      photo: report.place?.photo ?? null,
      words: `${name} ${report.reference} ${report.details} ${report.listing}`,
    };
  });
  const all = tab === 'reports' ? reportItems : placeItems;
  const items = all.filter(({ words }) => plain(words).includes(plain(query.trim())));
  const current = items.find(({ id }) => id === selected)?.id ?? items[0]?.id;
  const place = tab === 'places' ? places.find(({ id }) => id === current) : undefined;
  const report =
    tab === 'reports' ? reports.find(({ reference }) => reference === current) : undefined;

  const open = (id: string | undefined) => {
    setSelected(id);
    window.scrollTo({ top: 0 });
    if (id) requestAnimationFrame(() => work.current?.focus({ preventScroll: true }));
  };
  const reload = () =>
    void fetchDesk().then(
      (latest) => desk.update(() => latest),
      () => undefined,
    );
  const problem = (error: unknown): Problem => {
    const code = error instanceof ApiError ? error.code : undefined;
    const kind: Problem =
      code === 'VERSION_CONFLICT'
        ? 'conflict'
        : code === 'ALREADY_DECIDED' || code === 'NOT_FOUND'
          ? 'decided'
          : code === 'OWN_LISTING'
            ? 'own'
            : 'failed';
    setNotice({ ok: false, text: d.problems[kind] });
    if (kind === 'conflict' || kind === 'decided') reload();
    return kind;
  };
  const placeDecided = (done: StaffPlace, verdict: Verdict) => {
    const { name } = toUnit(done, locale, props.unitText);
    setNotice({
      ok: true,
      text: fill(verdict.decision === 'approved' ? d.approved : d.sentBack, { place: name }),
    });
    desk.update((data) => ({
      ...data,
      places: data.places.filter(({ id }) => id !== done.id),
      waiting: data.waiting - 1,
    }));
    open(undefined);
    reload();
  };
  const reportDecided = (done: StaffReport) => {
    setNotice({ ok: true, text: fill(d.closed, { reference: done.reference }) });
    desk.update((data) => ({
      ...data,
      reports: data.reports.filter(({ reference }) => reference !== done.reference),
      open: data.open - 1,
    }));
    open(undefined);
    reload();
  };

  const say = (n: number, one: string, many: string, none: string) =>
    n === 0 ? none : n === 1 ? one : fill(many, { n: number(n) });
  const first = placeItems[0];
  const heading: Record<Tab, { title: string; lede: string }> = {
    places: {
      title: say(waiting, d.placesOne, d.placesMany, d.placesNone),
      lede: first
        ? fill(d.longest, { place: first.title, ago: ago(places[0]?.submittedAt ?? '') })
        : d.placesNext,
    },
    reports: {
      title: say(openReports, d.reportsOne, d.reportsMany, d.reportsNone),
      lede: reports.length ? d.reportsLede : '',
    },
    decided: { title: d.nav.decided, lede: d.decidedLede },
    pilot: { title: d.pilotTitle, lede: d.pilotLede },
  };

  return (
    <Shell<Tab>
      data={props}
      name={d.title}
      active={tab}
      select={(id) => {
        setTab(id);
        setSelected(undefined);
        setQuery('');
        setNotice(undefined);
        setUnread(false);
      }}
      nav={[
        { id: 'places', icon: ListChecks, label: d.nav.places, count: waiting },
        { id: 'reports', icon: Flag, label: d.nav.reports, count: openReports },
        { id: 'decided', icon: History, label: d.nav.decided },
        { id: 'pilot', icon: Gauge, label: d.nav.pilot },
      ]}
      title={heading[tab].title}
      lede={heading[tab].lede}
    >
      {notice && (
        <p
          role={notice.ok ? 'status' : 'alert'}
          className={cn(
            'sticky top-16 z-20 mb-4 flex min-h-11 items-center rounded-sm px-4 shadow-float max-md:py-2 md:top-[4.5rem]',
            notice.ok ? 'bg-midnight text-on-midnight' : 'bg-accent-soft text-accent',
          )}
        >
          {notice.text}
        </p>
      )}
      {all.length > 0 && (tab === 'places' || tab === 'reports') && (
        <SplitView
          name="queue"
          remembered={props.queue}
          share={68}
          min={52}
          max={76}
          text={{ resize: props.t.resize, hide: props.t.hideList, show: props.t.showList }}
          main={
            // Phones show the list first and one case at a time after it.
            <div
              ref={work}
              tabIndex={-1}
              className={cn('outline-none', !selected && 'max-lg:hidden')}
            >
              <button
                type="button"
                onClick={() => open(undefined)}
                className={cn(secondary, 'mb-4 gap-2 lg:hidden')}
              >
                <ArrowLeft aria-hidden="true" className="size-4.5" strokeWidth={1.7} />
                {d.back}
              </button>
              {place && (
                <DeskPlace
                  key={place.id}
                  place={place}
                  data={props}
                  onChange={(next, text) => {
                    desk.update((data) => ({
                      ...data,
                      places: data.places.map((item) => (item.id === next.id ? next : item)),
                    }));
                    setNotice({ ok: true, text });
                  }}
                  onDecided={placeDecided}
                  onProblem={problem}
                />
              )}
              {report && (
                <DeskReport
                  key={report.reference}
                  report={report}
                  data={props}
                  onDecided={reportDecided}
                  onProblem={problem}
                />
              )}
            </div>
          }
          side={
            <div className={cn('h-full', selected && 'max-lg:hidden')}>
              <QueueList
                items={items}
                current={current}
                more={(tab === 'reports' ? openReports : waiting) - all.length}
                query={all.length > EASY_TO_SCAN ? query : null}
                onQuery={setQuery}
                onSelect={open}
                data={props}
              />
            </div>
          }
        />
      )}
      {unread && (
        <p role="alert" className="text-lg text-accent">
          {d.loadFailed}
        </p>
      )}
      {tab === 'decided' &&
        !unread &&
        (closed ? (
          <DeskDecided decided={decided} closed={closed} data={props} />
        ) : (
          <Skeleton className="h-72 w-full rounded-lg" />
        ))}
      {tab === 'pilot' &&
        !unread &&
        (measures ? (
          <DeskPilot measures={measures} data={props} />
        ) : (
          <Skeleton className="h-96 w-full rounded-lg" />
        ))}
    </Shell>
  );
}
