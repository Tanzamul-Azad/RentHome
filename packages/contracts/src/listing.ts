import { z } from 'zod';
import { BlockId } from './areas';
import { CommutePlace } from './landmarks';

export const categories = ['seat', 'room', 'mess', 'flat'] as const;
export const Category = z.enum(categories);
export type Category = z.infer<typeof Category>;

export const checkKinds = ['owner_permission', 'site_visit', 'photos_on_site', 'phone'] as const;
export const CheckKind = z.enum(checkKinds);
export type CheckKind = z.infer<typeof CheckKind>;

export const features = ['gas_line', 'ips', 'lift', 'meals', 'wifi'] as const;
export const Feature = z.enum(features);
export type Feature = z.infer<typeof Feature>;

const taka = z.number().int().nonnegative();

/** A full https address, or a photo uploaded to this site. */
export const PhotoUrl = z.union([
  z.url({ protocol: /^https$/ }),
  z.string().regex(/^\/media\/listings\/[A-Za-z0-9_-]+\.jpg$/),
]);
export type PhotoUrl = z.infer<typeof PhotoUrl>;

/** One result in search: the public projection of a vacant unit. No address, no phone. */
export const ListingCard = z.object({
  id: z.string(),
  category: Category,
  block: BlockId,
  gender: z.enum(['female', 'male', 'any']),
  rent: taka,
  /** null means the lister has not stated it yet: shown as unknown, never as zero. */
  serviceCharge: taka.nullable(),
  utilitiesEstimate: taka.nullable(),
  advanceMonths: z.number().int().nonnegative().nullable(),
  availableFrom: z.iso.date().optional(),
  commute: z.object({
    mode: z.enum(['walk', 'rickshaw', 'bus']).optional(),
    source: z.enum(['measured', 'estimate']).optional(),
    minutes: z.number().int().positive(),
    to: CommutePlace,
  }),
  features: z.array(Feature),
  /** The cover; the other photos are on the listing page. */
  photoUrl: PhotoUrl,
  photoCount: z.number().int().positive(),
  confirmedAt: z.iso.datetime(),
  checks: z.array(z.object({ kind: CheckKind, at: z.iso.datetime() })),
});
export type ListingCard = z.infer<typeof ListingCard>;
