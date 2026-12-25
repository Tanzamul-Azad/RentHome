import { z } from 'zod';
import { CommutePlace } from './landmarks';
import { ListingCard, PhotoUrl } from './listing';

export const photoKinds = ['room', 'building', 'view', 'common'] as const;
export const PhotoKind = z.enum(photoKinds);
export type PhotoKind = z.infer<typeof PhotoKind>;

export const houseRules = [
  'no_smoking',
  'guests_daytime',
  'no_pets',
  'cooking_allowed',
  'quiet_hours',
] as const;
export const HouseRule = z.enum(houseRules);
export type HouseRule = z.infer<typeof HouseRule>;

export const listerKinds = ['owner', 'manager', 'tenant'] as const;
export const ListerKind = z.enum(listerKinds);
export type ListerKind = z.infer<typeof ListerKind>;

export const travelModes = ['walk', 'rickshaw', 'bus'] as const;
export const TravelMode = z.enum(travelModes);
export type TravelMode = z.infer<typeof TravelMode>;

export const suits = ['student', 'worker', 'bachelor', 'family'] as const;
export const Suit = z.enum(suits);
export type Suit = z.infer<typeof Suit>;

export const amenities = [
  'water',
  'cylinder',
  'generator',
  'prepaid',
  'guard',
  'cctv',
  'parking',
  'roof',
  'balcony',
  'cook',
  'fridge',
] as const;
export const Amenity = z.enum(amenities);
export type Amenity = z.infer<typeof Amenity>;

export const bathrooms = ['attached', 'shared'] as const;
export const Bathroom = z.enum(bathrooms);
export type Bathroom = z.infer<typeof Bathroom>;

const count = z.number().int().nonnegative();

/**
 * The public detail of one vacant unit. Still no address, house number, precise location or phone:
 * those are revealed only to a signed-in renter after an explicit request.
 */
export const ListingDetail = ListingCard.extend({
  photos: z.array(z.object({ url: PhotoUrl, kind: PhotoKind })).min(1),
  floor: count,
  floors: z.number().int().positive(),
  /** null means the lister has not stated it. */
  bathroom: Bathroom.nullable(),
  /** For seats: how many people share the room, including the new renter. */
  roomShare: z.number().int().positive().nullable(),
  sizeSqft: z.number().int().positive().nullable(),
  availableFrom: z.iso.date(),
  minStayMonths: z.number().int().positive().nullable(),
  /** 24-hour "HH:MM"; null when the building has no gate time. */
  gateClosesAt: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .nullable(),
  rules: z.array(HouseRule),
  suits: z.array(Suit),
  amenities: z.array(Amenity),
  /** The lister lets signed-in renters ask for their number. */
  calls: z.boolean(),
  /** They also answer on WhatsApp, at the number shown on request. */
  whatsapp: z.boolean(),
  lister: z.object({
    kind: ListerKind,
    firstName: z.object({ bn: z.string(), en: z.string() }),
    /** Optional public thumbnail supplied by the account holder. */
    avatarPath: z
      .string()
      .regex(/^\/media\/avatars\/[a-z0-9_-]+\.(?:webp|avif|jpe?g|png)$/i)
      .nullish(),
    sinceYear: z.number().int(),
    repliesWithinHours: z.number().int().positive().nullable(),
  }),
  commutes: z
    .array(
      z.object({
        to: CommutePlace,
        minutes: z.number().int().positive(),
        mode: TravelMode,
        source: z.enum(['measured', 'estimate']).optional(),
      }),
    )
    .min(1),
});
export type ListingDetail = z.infer<typeof ListingDetail>;

/** Several listings at once (a saved list): those still shown, in the order asked. */
export const ListingDetails = z.object({ listings: z.array(ListingDetail) });
export type ListingDetails = z.infer<typeof ListingDetails>;
