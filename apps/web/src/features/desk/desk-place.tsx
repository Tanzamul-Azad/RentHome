'use client';

import { useRef, useState } from 'react';
import type { CheckKind, StaffPlace } from '@findspace/contracts';
import { Check, Phone, TriangleAlert } from 'lucide-react';
import { fill, formatNumber, formatShortDate, formatTaka } from '@findspace/i18n/format';
import { cn } from '@findspace/ui/cn';
import { Gallery } from '@/features/listing/gallery';
import { primary, secondary } from '@/features/workspace/shared';
import { toUnit } from '@/features/workspace/unit';
import { newIdempotencyKey } from '@/lib/api';
import { formatCallHours } from '@/lib/call-hours';
import { decidePlace, recordCheck, type Verdict } from './desk-api';
import { placeFacts, signalText } from './desk-facts';
import type { DeskProps, Problem } from './desk-props';
import { SendBack } from './send-back';
import { VisitPhoto } from './visit-photo';

/** One waiting place in full: what to look at twice, what the owner said, the checks, the verdict. */
export function DeskPlace({
  place,
  data,
  onChange,
  onDecided,
  onProblem,
}: {
  place: StaffPlace;
  data: DeskProps;
  onChange: (place: StaffPlace, message: string) => void;
  onDecided: (place: StaffPlace, verdict: Verdict) => void;
  onProblem: (error: unknown) => Problem;
}) {
  const { d, locale } = data;
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const verdictKey = useRef<string | null>(null);
  const unit = toUnit(place, locale, data.unitText);
  const total = formatNumber(place.photos.length, locale);
  // With no photo at all the panel above already says so.
  const signals = place.signals.filter(
    ({ kind }) => kind !== 'few_photos' || place.photos.length > 0,
  );
  const hours = formatCallHours(place.contact.hours, locale, d.hours);

  async function decide(verdict: Verdict) {
    if (busy) return;
    setBusy(true);
    try {
      await decidePlace(place, verdict, (verdictKey.current ??= newIdempotencyKey()));
      onDecided(place, verdict);
    } catch (error) {
      // A place that changed underneath needs a new decision, so the next try is a new request.
      if (onProblem(error) !== 'failed') verdictKey.current = null;
      setBusy(false);
    }
  }
  async function check(kind: CheckKind, passed: boolean) {
    if (busy) return;
    setBusy(true);
    try {
      onChange(await recordCheck(place.id, kind, passed, place.version), d.checked);
    } catch (error) {
      onProblem(error);
    }
    setBusy(false);
  }

  const headline = (
    <>
      <p className="text-[2rem] leading-tight tracking-[-0.03em] tabular-nums md:text-[2.5rem]">
        {unit.amount}
      </p>
      <h2 className="text-lg font-medium">{unit.name}</h2>
    </>
  );
  const bill = [
    [data.costText.rent, place.rent],
    [data.costText.service, place.serviceCharge],
    [data.costText.utilities, place.utilitiesEstimate],
  ] as const;

  return (
    <article className="motion-safe:animate-fade-in">
      {place.photos.length > 0 ? (
        <Gallery
          {...data.gallery}
          headline={headline}
          morphName={`review-${place.id}`}
          photos={unit.photos.map(({ url, alt }) => ({ url, kind: alt }))}
          photoOf={fill(data.unitText.photoOf, { n: '{n}', total })}
          allLabel={fill(data.gallery.allLabel, { n: total })}
          locale={locale}
        >
          {null}
        </Gallery>
      ) : (
        <div className="rounded-lg bg-tint-mist px-5 py-8 text-ink md:px-7">
          {headline}
          <p className="mt-3 text-[15px] text-accent">{d.noPhotos}</p>
        </div>
      )}

      {signals.length > 0 && (
        <section aria-labelledby="look-closer" className="mt-5 rounded-lg bg-sun-soft p-5 md:p-6">
          <h3
            id="look-closer"
            className="flex items-center gap-2 text-[1.0625rem] font-medium text-accent"
          >
            <TriangleAlert aria-hidden="true" className="size-5" strokeWidth={1.6} />
            {d.look}
          </h3>
          <ul className="mt-2 divide-y divide-accent/15 text-[15px] text-ink">
            {signals.map((signal) => (
              <li key={signal.kind} className="py-2.5 last:pb-0">
                {signalText(signal, data)}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-8 grid gap-x-12 gap-y-9 @3xl:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <section aria-labelledby="owner-facts">
          <h3 id="owner-facts" className="text-xl tracking-tight text-ink">
            {d.facts}
          </h3>
          <dl className="mt-3 divide-y divide-line border-y border-line text-[15px]">
            {placeFacts(place, data).map(([label, value]) => (
              <div
                key={label}
                className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 py-2.5"
              >
                <dt className="text-muted">{label}</dt>
                <dd className="text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <div className="grid content-start gap-9">
          <section aria-labelledby="owner-cost">
            <h3 id="owner-cost" className="text-xl tracking-tight text-ink">
              {d.cost}
            </h3>
            <dl className="mt-3 border-t border-line text-[15px]">
              {bill.map(([label, amount]) => (
                <div key={label} className="flex justify-between gap-4 border-b border-line py-2.5">
                  <dt className="text-muted">{label}</dt>
                  <dd className={cn('tabular-nums', amount === null ? 'text-accent' : 'text-ink')}>
                    {amount === null ? data.unitText.unknown : formatTaka(amount, locale)}
                  </dd>
                </div>
              ))}
              <div className="flex justify-between gap-4 py-3 text-lg font-medium text-ink">
                <dt>{d.total}</dt>
                <dd className="tabular-nums">{unit.amount}</dd>
              </div>
            </dl>
          </section>
          <section aria-labelledby="owner-contact" className="rounded-lg bg-tint-sky p-5">
            <h3 id="owner-contact" className="text-[1.0625rem] font-medium text-ink">
              {place.listerName ?? d.owner}
            </h3>
            <p className="mt-0.5 text-[15px] text-muted">
              {place.authority === 'agent'
                ? place.consent
                  ? d.agentConsent
                  : d.saysAgent
                : d.saysOwner}
            </p>
            {place.listerPhone ? (
              <a
                href={`tel:${place.listerPhone}`}
                className="mt-3 inline-flex min-h-11 items-center gap-2 font-medium text-navy underline-offset-4 hover:underline"
              >
                <Phone aria-hidden="true" className="size-4.5" strokeWidth={1.7} />
                <span>
                  {d.call}
                  <span className="block text-sm font-normal text-muted tabular-nums">
                    {place.listerPhone}
                  </span>
                </span>
              </a>
            ) : (
              <p className="mt-3 text-[15px] text-accent">{d.noPhone}</p>
            )}
            {hours && <p className="mt-1 text-sm text-muted">{hours}</p>}
          </section>
        </div>
      </div>

      <section aria-labelledby="desk-checks" className="mt-10">
        <h3 id="desk-checks" className="text-xl tracking-tight text-ink">
          {d.checks}
        </h3>
        <p className="mt-1 text-[15px] text-muted">{d.checksNote}</p>
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {unit.checks.map(({ kind, label, date }) => (
            <li key={kind} className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-1 py-1.5">
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-7 place-items-center rounded-full',
                  date ? 'bg-fresh-ink text-canvas' : 'border border-line-strong',
                )}
              >
                {date && <Check className="size-4" strokeWidth={2} />}
              </span>
              <span className="min-w-0 flex-1 text-[15px] text-ink">
                {label}
                {date && <span className="ml-2 text-sm text-fresh-ink">{date}</span>}
              </span>
              <button
                type="button"
                disabled={busy}
                aria-label={`${date ? d.undo : d.record}: ${label}`}
                onClick={() => void check(kind, !date)}
                className="min-h-11 px-2 text-sm font-medium text-navy underline-offset-4 hover:underline disabled:opacity-50"
              >
                {date ? d.undo : d.record}
              </button>
            </li>
          ))}
        </ul>
        <VisitPhoto place={place} data={data} onAdded={(next) => onChange(next, d.photoAdded)} />
      </section>

      <section
        aria-label={d.decision}
        // Phones: it stands on the section bar. The margins let it stay there at the end of the page.
        className="sticky bottom-0 z-10 mt-8 -mx-1 rounded-t-lg border border-b-0 border-line-strong bg-surface p-4 shadow-float max-md:bottom-[calc(3.875rem+max(0.5rem,env(safe-area-inset-bottom)))] max-md:-mb-11 md:p-5 md:max-lg:-mb-16"
      >
        {sending ? (
          <SendBack
            data={data}
            busy={busy}
            onCancel={() => setSending(false)}
            onSend={(reason, note) => void decide({ decision: 'sent_back', reason, note })}
          />
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <p className="min-w-0 flex-1 basis-60 text-[15px] text-muted max-sm:basis-full">
              {place.checks.length > 0
                ? fill(d.sent, {
                    ago: formatShortDate(new Date(place.submittedAt ?? data.now), locale),
                  })
                : d.noChecks}
            </p>
            <button
              type="button"
              className={cn(secondary, 'max-sm:flex-1')}
              disabled={busy}
              onClick={() => setSending(true)}
            >
              {d.sendBack}
            </button>
            <button
              type="button"
              className={cn(primary, 'max-sm:flex-1')}
              disabled={
                busy ||
                place.photos.length === 0 ||
                (place.authority !== 'owner' && !place.consent) ||
                !['site_visit', 'owner_permission', 'photos_on_site'].every((kind) =>
                  place.checks.some((item) => item.kind === kind),
                )
              }
              onClick={() => void decide({ decision: 'approved' })}
            >
              {d.approve}
            </button>
          </div>
        )}
      </section>
    </article>
  );
}
