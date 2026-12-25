import { z } from 'zod';
import { AreaId } from './areas';
import { Category, ListingCard } from './listing';

/*
 * The site's assistant (POST /v1/assistant). It answers with our own data: a search, homes, pages
 * by name. `text` holds a language model's words when one is set up; otherwise `topic` says what
 * the web words itself. It never carries an address of a page or anything that acts by itself.
 */

export const assistantTopics = [
  'hello',
  'thanks',
  'abilities',
  'fees',
  'total',
  'advance',
  'visit',
  'scam',
  'report',
  'checks',
  'fresh',
  'taken',
  'address',
  'number',
  'women',
  'areas',
  'post',
  'vacant',
  'photos',
  'alerts',
  'save',
  'compare',
  'message',
  'signin',
  'account',
  'erase',
  'language',
  'phone_app',
  'broken',
  'person',
  'papers',
  'privacy',
  'rent_guide',
  'place',
  'gone',
  'opening',
  'unclear',
] as const;

export const sitePages = [
  'search',
  'saved',
  'messages',
  'account',
  'host',
  'post',
  'help',
  'write',
  'report',
  'safety',
  'about',
  'terms',
  'privacy',
  'signin',
  'signup',
] as const;
export const SitePage = z.enum(sitePages);
export type SitePage = z.infer<typeof SitePage>;

export const assistantLimits = { question: 300, turn: 800, turns: 12 } as const;

export interface AssistantQuestion {
  /** The conversation so far; the last turn is the question. The server keeps none of it. */
  turns: { who: 'person' | 'assistant'; text: string }[];
  /** The search the conversation is on, as an address. */
  params: string;
  /** The homes in the last answer, in order, for "the second one". */
  shown: string[];
  /** The home whose page is open. */
  listing: string | null;
}

export const AssistantReply = z.object({
  topic: z.enum(assistantTopics).nullable(),
  text: z.string().nullable(),
  search: z
    .object({ params: z.string(), total: z.number().int(), unused: z.array(z.string()) })
    .nullable(),
  places: z.array(ListingCard),
  pages: z.array(SitePage),
  /** A page the person asked to open. */
  go: SitePage.nullable(),
  /** Offer to watch for this search. */
  offerAlert: z.boolean(),
  /** What a kind of place usually costs a month in all; `area` null means all of Dhaka. */
  guide: z
    .object({
      type: Category,
      low: z.number().int(),
      middle: z.number().int(),
      high: z.number().int(),
      count: z.number().int(),
      area: AreaId.nullable(),
    })
    .nullable(),
});
export type AssistantReply = z.infer<typeof AssistantReply>;

/** Whether an outside language model words the answers. */
export const AssistantAbout = z.object({ model: z.boolean() });
