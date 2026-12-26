import { Wordmark } from '@/components/wordmark';
import type { Dictionary } from '@/i18n/dictionary';

/** What an owner does after a place is live: the weekly message, as it looks on their phone. */
export function WeeklyReminder({ intro }: { intro: Dictionary['list']['intro'] }) {
  return (
    <section
      aria-labelledby="weekly-heading"
      className="reveal my-10 grid overflow-hidden rounded-xl bg-tint-mint md:my-16 lg:grid-cols-2"
    >
      <div className="px-5 pt-10 sm:px-6 md:px-12 md:pt-14 lg:self-center lg:pb-14 lg:pl-16">
        <h2
          id="weekly-heading"
          className="text-[1.9rem] leading-[1.15] tracking-[-0.025em] md:text-[2.75rem]"
        >
          {intro.weeklyTitle}
        </h2>
        <p className="mt-4 max-w-[42ch] text-lg text-navy">{intro.weekly}</p>
        <p className="mt-3 max-w-[42ch] text-lg text-navy">{intro.contact}</p>
      </div>
      <div
        aria-hidden="true"
        className="mx-auto mt-10 w-full max-w-[17.5rem] rounded-t-[2.25rem] bg-midnight p-3 pb-0 shadow-float sm:max-w-[20rem] lg:mt-14"
      >
        <div className="rounded-t-[1.6rem] bg-surface px-4 pt-5 pb-8">
          <div className="mx-auto h-1.5 w-16 rounded-full bg-line" />
          <p className="mt-5 text-center text-[13px] font-medium">
            <Wordmark name={intro.smsFrom} />
          </p>
          <p className="text-center text-[12px] text-muted">{intro.smsWhen}</p>
          <p className="mt-5 max-w-[85%] rounded-2xl rounded-bl-xs bg-subtle px-4 py-3 text-[14px]">
            {intro.reminder}
          </p>
          <p className="mt-4 rounded-sm bg-navy py-2.5 text-center text-[14px] font-medium text-canvas">
            {intro.reminderYes}
          </p>
          <p className="mt-2 rounded-sm border border-line-strong py-2.5 text-center text-[14px] font-medium">
            {intro.reminderNo}
          </p>
        </div>
      </div>
    </section>
  );
}
