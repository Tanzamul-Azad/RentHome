import type { Schema } from '@/lib/api';

/** The number people can quote about what they sent. Checked by hand: help stays without Zod. */
export const receipt: Schema<{ reference: string }> = {
  safeParse(value) {
    const reference = (value as { reference?: unknown } | null)?.reference;
    return typeof reference === 'string'
      ? { success: true, data: { reference } }
      : { success: false };
  },
};
