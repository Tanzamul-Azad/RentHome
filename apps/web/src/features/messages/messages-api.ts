import { Inbox, NumberShown, Thread, type Conversation } from '@renthome/contracts';
import { userResource } from '@/features/saved/user-resource';
import { api, ApiError, type Schema } from '@/lib/api';
import type { Dictionary } from '@/i18n/dictionary';

/** Conversations with owners and renters (/v1/me/messages, /v1/listings/<id>/…). */

const nothing: Schema<true> = { safeParse: () => ({ success: true, data: true }) };
const one = (id: string) => `/v1/me/messages/${encodeURIComponent(id)}`;
const listing = (id: string) => `/v1/listings/${encodeURIComponent(id)}`;

export const fetchInbox = (): Promise<Conversation[]> =>
  api('/v1/me/messages', { schema: Inbox, fresh: true }).then(({ conversations }) => conversations);

/** The signed-in person's conversations, latest first. */
export const inbox = userResource<Conversation[]>(fetchInbox, []);

export const fetchThread = (id: string, signal?: AbortSignal) =>
  api(one(id), { schema: Thread, fresh: true, ...(signal ? { signal } : {}) });

/** The first message about a place, or the next one when the conversation exists. */
export const ask = (id: string, text: string, idempotencyKey: string) =>
  api(`${listing(id)}/messages`, {
    method: 'POST',
    body: { text },
    schema: Thread,
    idempotencyKey,
  });

export const reply = (id: string, text: string, idempotencyKey: string) =>
  api(`${one(id)}/reply`, { method: 'POST', body: { text }, schema: Thread, idempotencyKey });

export const markRead = (id: string) => api(`${one(id)}/read`, { method: 'POST', schema: nothing });

export const setBlocked = (id: string, blocked: boolean) =>
  api(`${one(id)}/block`, { method: 'POST', body: { blocked }, schema: Thread });

/** The owner's number, when they agreed to share it. Kept only in this page's memory. */
export const showNumber = (id: string) =>
  api(`${listing(id)}/number`, { method: 'POST', schema: NumberShown });

type Problems = Dictionary['messages']['problems'];

/** What to tell the person when a call failed. */
export function problemText(error: unknown, problems: Problems): string {
  const code = error instanceof ApiError ? error.code : '';
  return code in problems ? problems[code as keyof Problems] : problems.failed;
}
