import { z } from 'zod';

/*
 * The renter's own lists: saved places and vacancy alerts. Only the signed-in person can read
 * or change them; listing ids are public codes, never unit or address data.
 */

export const SavedIds = z.object({ ids: z.array(z.string()) });
export type SavedIds = z.infer<typeof SavedIds>;

export const alertFrequencies = ['instant', 'daily'] as const;
export const AlertFrequency = z.enum(alertFrequencies);
export type AlertFrequency = z.infer<typeof AlertFrequency>;

export const AlertChannels = z
  .object({ sms: z.boolean(), email: z.boolean() })
  .refine((channels) => channels.sms || channels.email, { message: 'NO_CHANNEL' });
export type AlertChannels = z.infer<typeof AlertChannels>;

export const AlertInput = z.object({
  /** The search as URL parameters (`type=seat&max=7000`), exactly as the results page shows it. */
  query: z.string().max(500),
  channels: AlertChannels,
  frequency: AlertFrequency,
});
export type AlertInput = z.infer<typeof AlertInput>;

export const Alert = AlertInput.extend({
  id: z.string(),
  createdAt: z.iso.datetime(),
  /** Homes it found that the person has not looked at yet, newest first. */
  newPlaces: z.array(z.string()),
});
export type Alert = z.infer<typeof Alert>;

export const Alerts = z.object({ alerts: z.array(Alert) });
export type Alerts = z.infer<typeof Alerts>;
