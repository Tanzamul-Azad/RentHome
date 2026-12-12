import { z } from 'zod';
export const ListingReport = z.object({
  listing: z.string().min(1).max(80),
  reason: z.enum(['taken', 'incorrect', 'scam', 'harassment', 'other']),
  details: z.string().trim().max(500),
});
export const ReportReceipt = z.object({ reference: z.string().min(1) });
