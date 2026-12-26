'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import type { StaffReport } from '@findspace/contracts';
import { ArrowUpRight } from 'lucide-react';
import { fill, formatAgo, formatNumber } from '@findspace/i18n/format';
import { cn } from '@findspace/ui/cn';
import { Field } from '@findspace/ui/field';
import { primary, secondary } from '@/features/workspace/shared';
import { newIdempotencyKey } from '@/lib/api';
import { decideReport, type ReportVerdict } from './desk-api';
import type { DeskProps, Problem } from './desk-props';
import { glimpseName } from './glimpse-name';
import { Thumb } from './queue-list';
import { noteStyles } from './send-back';

/** One open report: the place, the renter's own words, and what we do about it. */
export function DeskReport({
  report,
  data,
  onDecided,
  onProblem,
}: {
  report: StaffReport;
  data: DeskProps;
  onDecided: (report: StaffReport, verdict: ReportVerdict) => void;
  onProblem: (error: unknown) => Problem;
}) {
  const { d, locale } = data;
  const [note, setNote] = useState('');
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const key = useRef<string | null>(null);

  async function decide(status: ReportVerdict['status'], takeDown: boolean) {
    if (busy) return;
    if (note.trim().length < 3) {
      setMissing(true);
      box.current?.focus();
      return;
    }
    setBusy(true);
    const verdict = { status, takeDown, note: note.trim() };
    try {
      onDecided(
        await decideReport(report.reference, verdict, (key.current ??= newIdempotencyKey())),
        verdict,
      );
    } catch (error) {
      if (onProblem(error) !== 'failed') key.current = null;
      setBusy(false);
    }
  }

  return (
    <article className="rounded-lg border border-line-strong bg-surface p-5 motion-safe:animate-fade-in md:p-7">
      <header className="flex flex-wrap items-center gap-4 max-sm:items-start max-sm:gap-y-2">
        <Thumb
          photo={report.place?.photo ?? null}
          className="h-16 w-20 sm:h-20 sm:w-28 md:h-24 md:w-36"
        />
        <div className="min-w-0 flex-1 max-sm:basis-1/2">
          <p className="text-sm text-muted">{glimpseName(report.place, data)}</p>
          <h2 className="text-2xl tracking-tight text-ink md:text-[1.75rem]">
            {data.reportReason[report.reason]}
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            {report.reference} · {formatAgo(new Date(report.createdAt), new Date(data.now), locale)}
          </p>
          {report.others > 0 && (
            <p className="mt-1 text-sm text-accent">
              {fill(d.common.others, { n: formatNumber(report.others, locale) })}
            </p>
          )}
        </div>
        <Link
          href={`/${locale}/listing/${report.listing}`}
          className="inline-flex min-h-11 items-center gap-1 text-sm font-medium max-sm:w-full text-navy underline-offset-4 hover:underline"
        >
          {d.seeListing}
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
      </header>
      <section aria-labelledby="renter-words" className="mt-6">
        <h3 id="renter-words" className="text-sm text-muted">
          {d.wrote}
        </h3>
        {report.details ? (
          <blockquote className="mt-1.5 max-w-[60ch] text-lg text-pretty wrap-anywhere whitespace-pre-wrap text-ink">
            {report.details}
          </blockquote>
        ) : (
          <p className="mt-1.5 text-ink">{d.wroteNothing}</p>
        )}
      </section>
      <div className="mt-7 border-t border-line pt-5">
        <Field
          label={d.why}
          hint={d.whyHint}
          error={missing ? d.whyMissing : null}
          errorPrefix={data.errorPrefix}
        >
          {(ids) => (
            <textarea
              {...ids}
              ref={box}
              rows={3}
              maxLength={1000}
              value={note}
              onChange={(event) => {
                setNote(event.target.value);
                setMissing(false);
              }}
              className={noteStyles}
            />
          )}
        </Field>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            className={cn(primary, 'max-sm:w-full')}
            disabled={busy}
            onClick={() => void decide('actioned', true)}
          >
            {d.takeDown}
          </button>
          <button
            type="button"
            className={cn(secondary, 'max-sm:w-full')}
            disabled={busy}
            onClick={() => void decide('actioned', false)}
          >
            {d.keep}
          </button>
          <button
            type="button"
            className="min-h-11 px-2 text-sm font-medium text-navy underline-offset-4 hover:underline disabled:opacity-50 max-sm:w-full"
            disabled={busy}
            onClick={() => void decide('dismissed', false)}
          >
            {d.dismiss}
          </button>
        </div>
      </div>
    </article>
  );
}
