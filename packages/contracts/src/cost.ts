import type { ListingCard } from './listing';

export interface Cost {
  /** Rent plus every known monthly part. */
  monthly: number;
  /** True when a monthly part is unknown, so `monthly` is a lower bound. */
  monthlyIsPartial: boolean;
  /** Advance plus the first month, or null when the advance is unknown. */
  moveIn: number | null;
}

export function costOf(
  listing: Pick<ListingCard, 'rent' | 'serviceCharge' | 'utilitiesEstimate' | 'advanceMonths'>,
): Cost {
  const monthly = listing.rent + (listing.serviceCharge ?? 0) + (listing.utilitiesEstimate ?? 0);
  return {
    monthly,
    monthlyIsPartial: listing.serviceCharge === null || listing.utilitiesEstimate === null,
    moveIn: listing.advanceMonths === null ? null : listing.rent * listing.advanceMonths + monthly,
  };
}
