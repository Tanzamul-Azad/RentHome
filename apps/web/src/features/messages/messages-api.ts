import { Inbox, NumberShown, Thread, type Conversation } from '@findspace/contracts';
import { userResource } from '@/features/saved/user-resource';
import { api, ApiError, type Schema } from '@/lib/api';
import type { Dictionary } from '@/i18n/dictionary';
import type { VisitAnswer } from './visit-card';

/** Conversations with owners and renters (/v1/me/messages, /v1/listings/<id>/…). */

const nothing: Schema<true> = { safeParse: () => ({ success: true, data: true }) };
const one = (id: string) => `/v1/me/messages/${encodeURIComponent(id)}`;
const listing = (id: string) => `/v1/listings/${encodeURIComponent(id)}`;

export async function fetchInbox(): Promise<Conversation[]> {
  const rows = new Map<string, Conversation>();
  for (let offset = 0; ; offset += 50) {
    const { conversations } = await api('/v1/me/messages?offset=' + offset, {
      schema: Inbox,
      fresh: true,
    });
    for (const row of conversations) rows.set(row.id, row);
    if (conversations.length < 50) return [...rows.values()];
  }
}

/** The signed-in person's conversations, latest first. */
export const inbox = userResource<Conversation[]>(fetchInbox, []);

export const fetchThread = (id: string, signal?: AbortSignal, before?: number) =>
  api(one(id) + (before ? '?before=' + before : ''), {
    schema: Thread,
    fresh: true,
    ...(signal ? { signal } : {}),
  });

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

/** Ask to see a place, from its page. */
export const askVisit = (id: string, time: Date, idempotencyKey: string) =>
  api(`${listing(id)}/visits`, {
    method: 'POST',
    body: { at: time.toISOString() },
    schema: Thread,
    idempotencyKey,
  });

/** Suggest a time inside a conversation, first or instead of the last one. */
export const suggestVisit = (id: string, time: Date, idempotencyKey: string) =>
  api(`${one(id)}/visits`, {
    method: 'POST',
    body: { at: time.toISOString() },
    schema: Thread,
    idempotencyKey,
  });

export const answerVisit = (id: string, message: number, state: VisitAnswer) =>
  api(`${one(id)}/visits/${message}`, { method: 'POST', body: { state }, schema: Thread });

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
