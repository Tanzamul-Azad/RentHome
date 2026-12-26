import { ProfileAvatar } from '@/components/profile-avatar';
import { formatTotal } from './format-total';
import { MessageCircle } from 'lucide-react';
import { costOf, placeName, type ListingDetail } from '@findspace/contracts';
import { fill, formatNumber, formatTaka, formatYear } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { cn } from '@findspace/ui/cn';
import { AskButton } from '@/features/assistant/ask-button';
import type { Dictionary } from '@/i18n/dictionary';
import { isSample } from '../search/data';
import { AskOwner } from './ask-owner';
import { CostBar } from './cost-bar';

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
  const place = fill(t.listing.categoryIn, {
    category: t.listing.category[listing.category],
    block: placeName(listing.block, locale),
  });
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
      className="scroll-mt-20 overflow-hidden rounded-lg border border-line bg-surface md:max-lg:grid md:max-lg:grid-cols-2"
    >
      {/* The one bold moment: the full monthly total on midnight, as on the owner's head band. */}
      <div className="bg-midnight px-5 pt-5 pb-6 text-on-midnight md:px-6 md:pt-6 md:max-lg:col-span-2">
        <h2 className="text-sm text-on-midnight-muted">{d.cost.title}</h2>
        <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <span className="text-[2.75rem] leading-none font-normal tracking-[-0.03em] tabular-nums">
            {totalText(listing, locale, t)}
          </span>
          <span className="text-sm text-on-midnight-muted">
            {costOf(listing).monthlyIsPartial ? t.listing.perMonthOnly : t.listing.perMonth}
          </span>
        </p>
      </div>

      <div className="p-5 md:p-6">
        <CostBar {...listing} />
        <dl className="mt-4 flex flex-col gap-2 text-[15px] tabular-nums">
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
            {/* The label keeps its line; the basis under the amount wraps instead. */}
            <dt className="shrink-0">{d.cost.moveIn}</dt>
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
      </div>

      <div className="border-line max-md:border-t md:max-lg:border-l lg:border-t">
        <div className="px-5 pt-5 md:px-6">
          <div className="flex items-start gap-3">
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
        </div>
        <AskOwner
          id={listing.id}
          place={place}
          name={name}
          calls={listing.calls}
          whatsapp={listing.whatsapp}
          locale={locale}
          t={d.ask}
          problems={t.messages.problems}
          visit={t.messages.visit}
          finish={t.messages.finish}
        />
        <p className="px-5 pb-5 text-[13px] text-muted md:px-6">
          {isSample(listing.id) ? d.contact.preview : d.contact.free}
        </p>
      </div>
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
      <div className="page-width mx-auto flex items-center gap-2.5 pt-3">
        <a href="#listing-cost" className="min-w-0 flex-1">
          <span className="block text-xl leading-tight tracking-[-0.02em] tabular-nums">
            {totalText(listing, locale, t)}
          </span>
          <span className="text-[13px] text-muted">
            {costOf(listing).monthlyIsPartial ? t.listing.perMonthOnly : t.listing.perMonth}
          </span>
          <span className="sr-only">. {t.detail.contact.viewCosts}</span>
        </a>
        <AskButton
          locale={locale}
          news={t.common.ask.news}
          className="shrink-0 rounded-full"
          markClassName="grid size-12 place-items-center rounded-full bg-tint-sky text-navy"
        >
          <span className="sr-only">{t.common.ask.open}</span>
        </AskButton>
        <a href="#listing-ask" className={cn(primaryButton, 'shrink-0 max-[359px]:px-4')}>
          <MessageCircle
            aria-hidden="true"
            className="size-5 max-[359px]:hidden"
            strokeWidth={1.75}
          />
          {t.detail.contact.message}
        </a>
      </div>
    </div>
  );
}
