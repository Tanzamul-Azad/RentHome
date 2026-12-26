import type { CommutePlace, Cost, ListingDetail } from '@findspace/contracts';

/** What sets two places apart, in the order it matters; `better` is the place it speaks for. */
export type Difference =
  | { kind: 'monthly' | 'moveIn'; better: 0 | 1; amount: number }
  | { kind: 'closer'; better: 0 | 1; minutes: number; to: CommutePlace };

interface Compared {
  listing: Pick<ListingDetail, 'commutes'>;
  cost: Cost;
}

/** A few minutes either way is not a difference: travel times are estimates. */
const minutesThatMatter = 5;

/** Only differences both places' answers support: nothing is said while a cost is unknown. */
export function differences(a: Compared, b: Compared): Difference[] {
  const found: Difference[] = [];
  const money = (kind: 'monthly' | 'moveIn', one: number, two: number) => {
    if (one !== two) found.push({ kind, better: one < two ? 0 : 1, amount: Math.abs(one - two) });
  };
  if (!a.cost.monthlyIsPartial && !b.cost.monthlyIsPartial) {
    money('monthly', a.cost.monthly, b.cost.monthly);
    if (a.cost.moveIn !== null && b.cost.moveIn !== null)
      money('moveIn', a.cost.moveIn, b.cost.moveIn);
  }
  const trips = a.listing.commutes.flatMap((trip) => {
    const other = b.listing.commutes.find(({ to }) => to === trip.to);
    return other ? [{ to: trip.to, gap: other.minutes - trip.minutes }] : [];
  });
  const widest = trips.sort((x, y) => Math.abs(y.gap) - Math.abs(x.gap))[0];
  if (widest && Math.abs(widest.gap) >= minutesThatMatter)
    found.push({
      kind: 'closer',
      better: widest.gap > 0 ? 0 : 1,
      minutes: Math.abs(widest.gap),
      to: widest.to,
    });
  return found;
}
