import { z } from 'zod';
import { BlockId } from './areas';
import { Bathroom, PhotoKind } from './detail';
import { Category, CheckKind, Feature, PhotoUrl } from './listing';

/** A lister's own place as their workspace shows it (GET /v1/me/places). Never public. */

export const reviewStates = ['draft', 'in_review', 'approved', 'rejected'] as const;
export const ReviewState = z.enum(reviewStates);
export type ReviewState = z.infer<typeof ReviewState>;

export const availabilityStates = ['available', 'paused', 'rented'] as const;
export const AvailabilityState = z.enum(availabilityStates);
export type AvailabilityState = z.infer<typeof AvailabilityState>;

export const availabilityActions = ['confirm', 'pause', 'rented', 'reopen'] as const;
export type AvailabilityAction = (typeof availabilityActions)[number];

export const sentBackReasons = [
  'photos',
  'cost',
  'facts',
  'permission',
  'duplicate',
  'other',
] as const;
export const SentBackReason = z.enum(sentBackReasons);
export type SentBackReason = z.infer<typeof SentBackReason>;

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
  floor: z.number().int().nonnegative().nullable(),
  floors: z.number().int().positive().nullable(),
  bathroom: Bathroom.nullable(),
  roomShare: z.number().int().positive().nullable(),
  sizeSqft: z.number().int().positive().nullable(),
  minStayMonths: z.number().int().positive().nullable(),
  gateClosesAt: z.string().nullable(),
  options: z.array(z.string()),
  fee: z
    .object({
      state: z.enum(['due', 'pending', 'paid', 'refunded']),
      amount: z.number().int().positive(),
      reference: z.uuid(),
      receipt: z.string().nullable(),
      enabled: z.boolean(),
    })
    .nullish(),
  authority: z.enum(['owner', 'agent']),
  contact: z.object({ reveal: z.boolean(), whatsapp: z.boolean(), hours: z.string() }),
  photos: z.array(z.object({ id: z.number().int().positive(), url: PhotoUrl, kind: PhotoKind })),
  checks: z.array(z.object({ kind: CheckKind, at: z.iso.datetime({ offset: true }) })),
  /** Why staff sent the place back, until the lister sends it again. */
  sentBack: z
    .object({ reason: SentBackReason, note: z.string(), at: z.iso.datetime({ offset: true }) })
    .nullable(),
  /** Required answers still missing before the place can go to review. */
  missing: z.array(z.string()),
});
export type ListerPlace = z.infer<typeof ListerPlace>;

export const ListerPlaces = z.object({ places: z.array(ListerPlace) });
export type ListerPlaces = z.infer<typeof ListerPlaces>;

export const OwnerGrants = z.array(
  z.object({
    id: z.uuid(),
    listing: z.string(),
    agent: z.string(),
    names: z.object({ en: z.string().optional(), bn: z.string().optional() }),
    block: BlockId,
    floor: z.number().int(),
    rent: z.number().int(),
    version: z.number().int(),
    active: z.boolean(),
    expires: z.iso.datetime({ offset: true }),
  }),
);
export const CheckoutResult = z.object({ url: z.url({ protocol: /^https$/ }).nullable() });
export const ConsentSaved = z.object({});
