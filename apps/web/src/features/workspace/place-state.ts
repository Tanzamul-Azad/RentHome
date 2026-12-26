import type { ListerPlace } from '@findspace/contracts';

/** A place leaves search this long after its last confirmation (API LISTING_CONFIRM_WINDOW_DAYS). */
export const windowDays = 14;
const dayMs = 24 * 3600000;

export const placeStates = ['live', 'hidden', 'sentBack', 'draft', 'review', 'rented'] as const;
export type PlaceState = (typeof placeStates)[number];

export function placeState(place: ListerPlace, now: number): PlaceState {
  if (place.review === 'draft') return 'draft';
  if (place.review === 'rejected') return 'sentBack';
  if (place.review === 'in_review') return 'review';
  if (place.availability === 'rented') return 'rented';
  if (place.fee && place.fee.state !== 'paid') return 'hidden';
  if (place.availability === 'paused' || !place.confirmedAt) return 'hidden';
  return now >= leavesSearch(place.confirmedAt) ? 'hidden' : 'live';
}

/** The owner has to do something before renters can see the place (again). */
export const needsOwner = (state: PlaceState) =>
  state === 'hidden' || state === 'sentBack' || state === 'draft';

export const leavesSearch = (confirmedAt: string) => Date.parse(confirmedAt) + windowDays * dayMs;

export const hoursLeft = (confirmedAt: string, now: number) =>
  Math.max(0, Math.ceil((leavesSearch(confirmedAt) - now) / 3600000));
