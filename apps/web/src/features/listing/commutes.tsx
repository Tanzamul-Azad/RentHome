import type { ListingDetail } from '@findspace/contracts';
import { fill, formatNumber } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { HomeIcon } from '@/components/home-icons';
import type { Dictionary } from '@/i18n/dictionary';

/** The API knows many places across Dhaka; only the ones near this home help here. */
const SHOWN = 6;

/** Travel times drawn to the same scale, nearest first, so near and far show before any reading. */
export function Commutes({
  commutes,
  locale,
  t,
}: {
  commutes: ListingDetail['commutes'];
  locale: Locale;
  t: Dictionary;
}) {
  const d = t.detail.commute;
  const n = (value: number) => formatNumber(value, locale);
  const nearest = commutes.toSorted((a, b) => a.minutes - b.minutes).slice(0, SHOWN);
  const longest = Math.max(...nearest.map(({ minutes }) => minutes));
  return (
    <>
      <ul className="grid gap-3.5">
        {nearest.map(({ to, minutes, mode }) => (
          <li
            key={to}
            className="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-2 sm:grid-cols-[16rem_1fr_5rem]"
          >
            <span className="flex items-center gap-3 text-[15px] text-ink">
              <HomeIcon name={mode} className="size-6 text-navy" />
              <span>
                {t.listing.places[to]} <span className="text-muted">{d[mode]}</span>
              </span>
            </span>
            <span
              aria-hidden="true"
              className="h-2 rounded-full bg-tint-sky max-sm:col-span-2 max-sm:row-start-2"
            >
              <span
                className="block h-full rounded-full bg-navy"
                style={{ width: `${Math.round((minutes / longest) * 100)}%` }}
              />
            </span>
            <span className="text-right text-lg tracking-[-0.02em] text-ink tabular-nums">
              {fill(d.minutes, { min: n(minutes) })}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-muted">{d.note}</p>
    </>
  );
}
