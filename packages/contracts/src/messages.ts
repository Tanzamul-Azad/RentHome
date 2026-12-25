import { z } from 'zod';
import { BlockId } from './areas';
import { Category, PhotoUrl } from './listing';

/*
 * Conversations between a renter and a lister about one place. Only the two of them can read one.
 * People appear by first name; a phone number is shown only after an explicit request (NumberShown).
 */

const at = z.iso.datetime({ offset: true });

/** What the system noticed in a message: money asked for first, a secret code, or a link. */
export const messageWarnings = ['advance', 'code', 'link'] as const;
export const MessageWarning = z.enum(messageWarnings);
export type MessageWarning = z.infer<typeof MessageWarning>;

export const messageMax = 1000;

/** A time to see the place, or the answer to one. "changed" gave way to another time. */
export const Visit = z.object({
  at,
  state: z.enum(['asked', 'agreed', 'declined', 'cancelled', 'changed']),
  answer: z.boolean(),
});
export type Visit = z.infer<typeof Visit>;

export const Message = z.object({
  id: z.number().int().positive(),
  /** Empty on a visit. */
  text: z.string(),
  visit: Visit.nullable(),
  mine: z.boolean(),
  at,
  /** Only on messages the reader received; the sender is not told. */
  warnings: z.array(MessageWarning),
});
export type Message = z.infer<typeof Message>;

export const Conversation = z.object({
  id: z.string(),
  role: z.enum(['renter', 'lister']),
  place: z.object({
    id: z.string(),
    category: Category.nullable(),
    block: BlockId.nullable(),
    photoUrl: PhotoUrl.nullable(),
    /** False once the place left search, so it has no page to open. */
    shown: z.boolean(),
  }),
  /** The other person, or null once they deleted their account. */
  with: z
    .object({
      firstName: z.object({ bn: z.string(), en: z.string() }),
      avatarPath: z.string().nullable(),
      sinceYear: z.number().int(),
    })
    .nullable(),
  /** The renter can also reach the lister on WhatsApp. */
  whatsapp: z.boolean(),
  last: Message.nullable(),
  unread: z.number().int().nonnegative(),
  /** Who stopped the conversation, if anyone; only they can open it again. */
  blocked: z.enum(['you', 'them']).nullable(),
});
export type Conversation = z.infer<typeof Conversation>;

export const Inbox = z.object({ conversations: z.array(Conversation) });
export type Inbox = z.infer<typeof Inbox>;

export const Thread = Conversation.extend({
  hasEarlier: z.boolean().optional(),
  messages: z.array(Message),
  /** When the other person last read the conversation. */
  seenAt: at.nullable(),
});
export type Thread = z.infer<typeof Thread>;

/** A lister's number, after a renter asked for it. Never stored or put in an address. */
export const NumberShown = z.object({
  phone: z.string(),
  whatsapp: z.boolean(),
  /** When they like to be called, as "HH:MM-HH:MM", or empty. */
  hours: z.string(),
});
export type NumberShown = z.infer<typeof NumberShown>;
