import { ProfileAvatar } from '@/components/profile-avatar';
import { formatTotal } from './format-total';
import { Info, ReceiptText } from 'lucide-react';
import { costOf, type ListingDetail } from '@renthome/contracts';
import { fill, formatNumber, formatTaka, formatYear } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { cn } from '@renthome/ui/cn';
import type { Dictionary } from '@/i18n/dictionary';

interface ContactProps {
  listing: ListingDetail;
  locale: Locale;
  t: Dictionary;
}

const primaryButton =
  'inline-flex h-12 items-center justify-center gap-2 rounded-sm bg-navy px-5 text-[15px] font-medium text-canvas hover:bg-ink';

function totalText(listing: ListingDetail, locale: Locale, t: Dictionary): string {
  const cost = costOf(listing);
  return formatTotal(cost.monthly, cost.monthlyIsPartial, locale, t.listing.from);
}

/** The sticky card on wide screens, and an ordinary section on phones: cost, then contact, then lister. */
export function ContactPanel({ listing, locale, t }: ContactProps) {
  const d = t.detail;
  const cost = costOf(listing);
  const taka = (value: number) => formatTaka(value, locale);
  const name = listing.lister.firstName[locale];
  const rows = [
    { label: d.cost.rent, value: taka(listing.rent), unknown: false },
    {
      label: d.cost.service,
      value:
        listing.serviceCharge === null
          ? d.cost.unknown
          : listing.serviceCharge === 0
            ? d.cost.none
            : taka(listing.serviceCharge),
      unknown: listing.serviceCharge === null,
    },
    {
      label: d.cost.utilities,
      value: listing.utilitiesEstimate === null ? d.cost.unknown : taka(listing.utilitiesEstimate),
      unknown: listing.utilitiesEstimate === null,
    },
  ];
  const replies = listing.lister.repliesWithinHours;

  return (
    <div
      id="listing-cost"
      tabIndex={-1}
      className="scroll-mt-20 rounded-lg border border-line bg-surface p-5 md:p-6 lg:shadow-rest"
    >
      <h2 className="text-sm text-muted">{d.cost.title}</h2>
      <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
        <span className="text-[2.75rem] leading-none font-normal tracking-[-0.03em] tabular-nums">
          {totalText(listing, locale, t)}
        </span>
        <span className="text-sm text-muted">
          {costOf(listing).monthlyIsPartial ? t.listing.perMonthOnly : t.listing.perMonth}
        </span>
      </p>

      <dl className="mt-5 flex flex-col gap-2 text-[15px] tabular-nums">
        {rows.map((row) => (
          <div key={row.label} className="flex justify-between gap-4">
            <dt className="text-muted">{row.label}</dt>
            <dd
              className={cn(
                row.unknown &&
                  'underline decoration-line-strong decoration-dotted underline-offset-4',
              )}
            >
              {row.value}
            </dd>
          </div>
        ))}
        <div className="mt-2 flex justify-between gap-4 border-t border-line pt-3">
          <dt>{d.cost.moveIn}</dt>
          <dd className="text-right">
            {cost.moveIn === null || listing.advanceMonths === null ? (
              <span className="text-muted">{d.cost.advanceUnknown}</span>
            ) : (
              <>
                <span className="font-medium">
                  {formatTotal(cost.moveIn, cost.monthlyIsPartial, locale, t.listing.from)}
                </span>
                <span className="block text-[13px] text-muted">
                  {fill(d.cost.moveInBasis, { n: formatNumber(listing.advanceMonths, locale) })}
                </span>
              </>
            )}
          </dd>
        </div>
      </dl>
      {cost.monthlyIsPartial && <p className="mt-3 text-[13px] text-muted">{d.cost.partial}</p>}

      <p className="mt-6 flex items-start gap-2 rounded-sm bg-tint-sky p-3 text-sm">
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        {d.contact.sample}
      </p>

      <div className="mt-6 flex items-start gap-3 border-t border-line pt-5">
        <span className="size-11 shrink-0">
          <ProfileAvatar name={name} path={listing.lister.avatarPath} />
        </span>
        <div>
          <h3 className="text-sm text-muted">{d.lister.title}</h3>
          <p className="mt-1 text-[15px] font-medium">
            {name} · {d.lister[listing.lister.kind]}
          </p>
          <p className="mt-1 text-[13px] text-muted">
            {fill(d.lister.since, { year: formatYear(listing.lister.sinceYear, locale) })}
            {' · '}
            {replies === null
              ? d.lister.repliesUnknown
              : replies === 1
                ? d.lister.repliesOne
                : fill(d.lister.replies, { n: formatNumber(replies, locale) })}
          </p>
        </div>
      </div>
      <p className="mt-5 text-[13px] text-muted">{d.contact.free}</p>
    </div>
  );
}

/** Phones: the total and the main action stay in the thumb zone while the page scrolls. */
export function MobileContactBar({ listing, locale, t }: ContactProps) {
  return (
    <div
      data-bottom-bar="contact"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-canvas/95 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto flex w-[min(1440px,100%-32px)] items-center justify-between gap-4 pt-3 md:w-[min(1440px,100%-48px)]">
        <p className="min-w-0">
          <span className="block text-xl leading-tight tracking-[-0.02em] tabular-nums">
            {totalText(listing, locale, t)}
          </span>
          <span className="text-[13px] text-muted">
            {costOf(listing).monthlyIsPartial ? t.listing.perMonthOnly : t.listing.perMonth}
          </span>
        </p>
        <a href="#listing-cost" className={cn(primaryButton, 'shrink-0')}>
          <ReceiptText aria-hidden="true" className="size-5" strokeWidth={1.75} />
          {t.detail.contact.viewCosts}
        </a>
      </div>
    </div>
  );
}
