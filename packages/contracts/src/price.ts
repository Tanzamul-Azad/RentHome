/** What owners pay, in taka (ADR 0019). The texts in `packages/i18n` that name a price are tested against these. */
export const ownerPrices = {
  /** Once for each place: it stays up until it is rented. */
  place: 299,
  /** Owner Pro, for several places. Not on sale yet. */
  proMonth: 999,
} as const;
