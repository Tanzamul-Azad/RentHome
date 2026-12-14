import { z } from 'zod';
import { BlockId } from './areas';
import { PhotoKind } from './detail';
import { Category, CheckKind, Feature } from './listing';

/** A lister's own place as their workspace shows it (GET /v1/me/places). Never public. */

export const reviewStates = ['draft', 'in_review', 'approved', 'rejected'] as const;
export const ReviewState = z.enum(reviewStates);
export type ReviewState = z.infer<typeof ReviewState>;

export const availabilityStates = ['available', 'paused', 'rented'] as const;
export const AvailabilityState = z.enum(availabilityStates);
export type AvailabilityState = z.infer<typeof AvailabilityState>;

export const availabilityActions = ['confirm', 'pause', 'rented', 'reopen'] as const;
export type AvailabilityAction = (typeof availabilityActions)[number];

export const ListerPlace = z.object({
  id: z.string(),
  /** Every change sends the version it read; a stale one gets 409 VERSION_CONFLICT. */
  version: z.number().int().positive(),
  review: ReviewState,
  availability: AvailabilityState,
  confirmedAt: z.iso.datetime({ offset: true }).nullable(),
  category: Category.nullable(),
  block: BlockId.nullable(),
  gender: z.enum(['female', 'male', 'any']).nullable(),
  rent: z.number().int().nonnegative().nullable(),
  serviceCharge: z.number().int().nonnegative().nullable(),
  utilitiesEstimate: z.number().int().nonnegative().nullable(),
  advanceMonths: z.number().int().nonnegative().nullable(),
  features: z.array(Feature),
  availableFrom: z.iso.date().nullable(),
  floor: z.number().int().nonnegative(),
  floors: z.number().int().positive(),
  gateClosesAt: z.string().nullable(),
  options: z.array(z.string()),
  authority: z.enum(['owner', 'agent']),
  contact: z.object({ reveal: z.boolean(), whatsapp: z.boolean(), hours: z.string() }),
  photos: z.array(z.object({ url: z.string(), kind: PhotoKind })),
  checks: z.array(z.object({ kind: CheckKind, at: z.iso.datetime({ offset: true }) })),
  /** Required answers still missing before the place can go to review. */
  missing: z.array(z.string()),
});
export type ListerPlace = z.infer<typeof ListerPlace>;

export const ListerPlaces = z.object({ places: z.array(ListerPlace) });
export type ListerPlaces = z.infer<typeof ListerPlaces>;
