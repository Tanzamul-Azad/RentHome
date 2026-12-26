import Link from 'next/link';
import { costOf, placeName } from '@findspace/contracts';
import { fill, formatTaka } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { Skeleton } from '@findspace/ui/skeleton';
import type { Dictionary } from '@/i18n/dictionary';
import { examplePlace } from './example-place';

/** What a month really costs, on a place that is vacant now. */
export async function ExampleReceipt({ locale, t }: { locale: Locale; t: Dictionary }) {
  const place = await examplePlace();
  if (!place) return null;
  const r = t.about.receipt;
  const amounts = {
    rent: place.rent,
    service: place.serviceCharge ?? 0,
    utilities: place.utilitiesEstimate ?? 0,
  };
  return (
    <div className="w-full max-w-sm text-[15px]">
      <Link
        href={`/${locale}/listing/${place.id}`}
        className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
      >
        {fill(t.listing.categoryIn, {
          category: t.listing.category[place.category],
          block: placeName(place.block, locale),
        })}
      </Link>
      <dl className="mt-1">
        {(['rent', 'service', 'utilities'] as const).map((part) => (
          <div key={part} className="flex justify-between gap-4 py-1.5">
            <dt className="text-muted">{r[part]}</dt>
            <dd className="tabular-nums">{formatTaka(amounts[part], locale)}</dd>
          </div>
        ))}
        <div className="mt-3 flex items-baseline justify-between gap-4 border-t border-dashed border-line-strong pt-4">
          <dt>{r.total}</dt>
          <dd className="text-3xl font-medium tabular-nums">
            {formatTaka(costOf(place).monthly, locale)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

/** The same shape while the place is being fetched, so nothing moves when it arrives. */
export function ReceiptSkeleton() {
  return <Skeleton className="h-[13.5rem] w-full max-w-sm rounded-md" />;
}
