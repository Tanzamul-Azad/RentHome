import { z } from 'zod';

/** An API error, RFC 9457 `application/problem+json`, with our stable `code` and optional hints. */
export const Problem = z.object({
  type: z.string().optional(),
  title: z.string().optional(),
  status: z.number().int(),
  code: z.string(),
  detail: z.string().optional(),
  /** Field-level problems for forms: the field's path and a code. */
  errors: z.array(z.object({ field: z.string(), code: z.string() })).optional(),
  /** Seconds to wait before trying again (429). */
  retryAfter: z.number().int().nonnegative().optional(),
  /** Tries left before a lock (wrong code). */
  attemptsLeft: z.number().int().nonnegative().optional(),
  /** A short reference people can quote to support. */
  ref: z.string().optional(),
});
export type Problem = z.infer<typeof Problem>;
