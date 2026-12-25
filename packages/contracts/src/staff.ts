import { z } from 'zod';
import { BlockId } from './areas';
import { ListerPlace, SentBackReason } from './lister';
import { Category, PhotoUrl } from './listing';

/* Checking places and reports (GET /v1/staff/…). Staff only: it carries listers' phone numbers. */

const at = z.iso.datetime({ offset: true });
const taka = z.number().int().nonnegative().nullable();

/** Something to look at more closely. Never a verdict: a person decides. */
export const signalKinds = [
  'photo_reused',
  'reported_before',
  'rent_low',
  'rent_high',
  'sent_back_before',
  'few_photos',
  'cost_unknown',
] as const;
export const SignalKind = z.enum(signalKinds);
export type SignalKind = z.infer<typeof SignalKind>;

export const Signal = z.object({
  kind: SignalKind,
  /** Other places showing the same photo. */
  listings: z.array(z.string()),
  count: z.number().int().nonnegative().nullable(),
  low: taka,
  high: taka,
});
export type Signal = z.infer<typeof Signal>;

export const StaffPlace = ListerPlace.extend({
  consent: z.boolean().optional(),
  submittedAt: at.nullable(),
  lister: z.string(),
  listerName: z.string().nullable(),
  listerPhone: z.string().nullable(),
  signals: z.array(Signal),
});
export type StaffPlace = z.infer<typeof StaffPlace>;

/** What staff need to recognise a place by in a list; null when the place is gone. */
export const PlaceGlimpse = z
  .object({
    category: Category.nullable(),
    block: BlockId.nullable(),
    photo: PhotoUrl.nullable(),
  })
  .nullable();
export type PlaceGlimpse = z.infer<typeof PlaceGlimpse>;

export const Reviewed = z.object({
  listing: z.string(),
  place: PlaceGlimpse,
  decision: z.enum(['approved', 'sent_back']),
  reason: SentBackReason.nullable(),
  note: z.string(),
  at,
});
export type Reviewed = z.infer<typeof Reviewed>;

/** `waiting` counts every place in the queue; `places` holds the ones that waited longest. */
export const StaffPlaces = z.object({
  places: z.array(StaffPlace),
  waiting: z.number().int(),
  decided: z.array(Reviewed),
});
export type StaffPlaces = z.infer<typeof StaffPlaces>;

export const StaffReport = z.object({
  reference: z.string(),
  listing: z.string(),
  place: PlaceGlimpse,
  reason: z.enum(['taken', 'incorrect', 'scam', 'harassment', 'other']),
  details: z.string(),
  status: z.enum(['open', 'actioned', 'dismissed']),
  /** Other open reports about the same place. */
  others: z.number().int().nonnegative(),
  decisionNote: z.string(),
  createdAt: at,
  decidedAt: at.nullable(),
});
export type StaffReport = z.infer<typeof StaffReport>;

/** `open` counts every open report; `reports` holds the first of the status asked for. */
export const StaffReports = z.object({ reports: z.array(StaffReport), open: z.number().int() });
export type StaffReports = z.infer<typeof StaffReports>;

export const PilotMeasure = z.object({
  key: z.string(),
  /** null: nothing to count yet. */
  value: z.number().nullable(),
  unit: z.enum(['count', 'percent', 'hours']),
  target: z.number().nullable(),
  /** The target is a ceiling, not a floor. */
  atMost: z.boolean(),
  basedOn: z.number().int().nullable(),
});
export type PilotMeasure = z.infer<typeof PilotMeasure>;

export const Pilot = z.object({ measures: z.array(PilotMeasure) });
export type Pilot = z.infer<typeof Pilot>;
