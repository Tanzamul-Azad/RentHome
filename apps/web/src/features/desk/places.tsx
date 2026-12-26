'use client';

import { useCallback, useState } from 'react';
import type { StaffPlace } from '@findspace/contracts';
import { fill, formatAgo, formatNumber } from '@findspace/i18n/format';
import { Segmented, WorkspaceHead } from '@/features/workspace/shared';
import { toUnit } from '@/features/workspace/unit';
import { Cases, type Case } from './cases';
import { fetchPlaces, findWaiting } from './desk-api';
import { DeskDecided } from './desk-decided';
import { DeskPlace } from './desk-place';
import type { SectionProps } from './desk-props';
import { Loaded } from './loaded';
import { PlacesAll } from './places-all';
import { onProblem } from './problem';
import { go } from './route';
import { useFetched, useSettled } from './use-fetched';

type View = 'waiting' | 'all' | 'decided';

/** Places to check, every place there is, and what we decided. */
export function PlacesSection(props: SectionProps) {
  const { data, path, overview, say } = props;
  const { d, locale, now } = data;
  const view: View = path[0] === 'all' || path[0] === 'decided' ? path[0] : 'waiting';
  const queue = useFetched(fetchPlaces);
  const waiting = queue.data?.waiting ?? overview.data?.queues.places.waiting ?? 0;
  const number = (n: number) => formatNumber(n, locale);
  const ago = (at: string) => formatAgo(new Date(at), new Date(now), locale);
  const [query, setQuery] = useState('');
  // A link can name a place that waits behind the ones on the screen: it is looked up by its code.
  const named = path[1] ?? '';
  const words = query.trim() || (queue.data?.places.some(({ id }) => id === named) ? '' : named);
  const settled = useSettled(words);
  const behind = queue.data ? waiting - queue.data.places.length : 0;
  const found = useFetched(
    useCallback(
      async () => ({
        words: settled,
        places: settled && behind > 0 ? await findWaiting(settled) : [],
      }),
      [settled, behind],
    ),
  );
  /** Changes the places on the screen, whichever of the two lists they came from. */
  const change = (next: (places: StaffPlace[]) => StaffPlace[]) => {
    queue.change((old) => ({ ...old, places: next(old.places) }));
    found.change((old) => ({ ...old, places: next(old.places) }));
  };
  const reload = () => {
    queue.reload();
    overview.reload();
  };

  const asCase = (place: StaffPlace): Case => {
    const unit = toUnit(place, locale, data.unitText);
    return {
      id: place.id,
      title: unit.name,
      detail: [unit.amount, place.listerName].filter(Boolean).join(' · '),
      when: place.submittedAt ? fill(d.sent, { ago: ago(place.submittedAt) }) : '',
      photo: unit.photos[0]?.url ?? null,
      flag: place.signals.map(({ kind }) => d.flags[kind]).join(' · '),
      words: `${unit.name} ${place.listerName ?? ''} ${place.id}`,
    };
  };

  const first = queue.data?.places[0];
  const heading: Record<View, { title: string; lede: string }> = {
    waiting: {
      title:
        waiting === 0
          ? d.placesNone
          : waiting === 1
            ? d.placesOne
            : fill(d.placesMany, { n: number(waiting) }),
      lede: first?.submittedAt
        ? fill(d.longest, {
            place: toUnit(first, locale, data.unitText).name,
            ago: ago(first.submittedAt),
          })
        : d.placesNext,
    },
    all: { title: d.placesView.allTitle, lede: d.placesView.allLede },
    decided: { title: d.placesView.decided, lede: '' },
  };
  return (
    <>
      <WorkspaceHead {...heading[view]} />
      <div className="mb-6">
        <Segmented<View>
          label={d.views}
          value={view}
          onChange={(next) => (next === 'waiting' ? go('places') : go('places', next))}
          options={[
            { id: 'waiting', label: d.placesView.waiting, count: number(waiting) },
            { id: 'all', label: d.placesView.all },
            { id: 'decided', label: d.placesView.decided },
          ]}
        />
      </div>
      {view === 'all' ? (
        <PlacesAll {...props} onTakenDown={reload} />
      ) : (
        <Loaded from={queue} d={d} className="h-96">
          {({ places: longest, decided }) => {
            const known = new Set(longest.map(({ id }) => id));
            const places = [
              ...longest,
              ...(found.data?.places.filter(({ id }) => !known.has(id)) ?? []),
            ];
            return view === 'decided' ? (
              <DeskDecided decided={decided} data={data} />
            ) : (
              places.length > 0 && (
                <Cases
                  at={['places', 'waiting']}
                  cases={places.map(asCase)}
                  more={query.trim() ? 0 : behind}
                  looking={behind > 0 && !found.failed && found.data?.words !== words}
                  onQuery={setQuery}
                  data={data}
                >
                  {(id) => {
                    const place = places.find((one) => one.id === id);
                    return (
                      place && (
                        <DeskPlace
                          place={place}
                          data={data}
                          onChange={(next, text) => {
                            change((old) => old.map((one) => (one.id === next.id ? next : one)));
                            say({ ok: true, text });
                          }}
                          onDecided={(done, { decision }) => {
                            const { name } = toUnit(done, locale, data.unitText);
                            const said = decision === 'approved' ? d.approved : d.sentBack;
                            say({ ok: true, text: fill(said, { place: name }) });
                            change((old) => old.filter((one) => one.id !== done.id));
                            queue.change((old) => ({ ...old, waiting: old.waiting - 1 }));
                            window.scrollTo({ top: 0 });
                            reload();
                          }}
                          onProblem={onProblem(props, reload)}
                        />
                      )
                    );
                  }}
                </Cases>
              )
            );
          }}
        </Loaded>
      )}
    </>
  );
}
