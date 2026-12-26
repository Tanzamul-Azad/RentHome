import type { Session, SessionUser } from '@findspace/contracts';
import { api, type Schema } from '@/lib/api';

/*
 * The two calls the header makes on every page. They are checked by hand instead of with the
 * Zod schemas in packages/contracts, so public pages do not download Zod for a "Sign in" button.
 * The shape is the same as contracts' Session; the auth tests cover both.
 */

const isText = (value: unknown) => typeof value === 'string';
const isTextOrNull = (value: unknown) => value === null || typeof value === 'string';
const intents: readonly unknown[] = ['find', 'list', 'both'];

function isUser(value: unknown): value is SessionUser {
  if (typeof value !== 'object' || value === null) return false;
  const user = value as Record<string, unknown>;
  return (
    isText(user.id) &&
    isTextOrNull(user.firstName) &&
    (user.avatarPath === undefined || isTextOrNull(user.avatarPath)) &&
    isTextOrNull(user.phoneMasked) &&
    isTextOrNull(user.email) &&
    (user.intent === null || intents.includes(user.intent)) &&
    typeof user.profileComplete === 'boolean' &&
    isText(user.search) &&
    Array.isArray(user.staff) &&
    user.staff.every(isText)
  );
}

const session: Schema<Session> = {
  safeParse(value) {
    const user =
      typeof value === 'object' && value !== null ? (value as { user?: unknown }).user : undefined;
    if (user === null) return { success: true, data: { user: null } };
    return isUser(user) ? { success: true, data: { user } } : { success: false };
  },
};

const empty: Schema<Record<string, never>> = { safeParse: () => ({ success: true, data: {} }) };

export const fetchSession = () =>
  api('/v1/auth/session', { schema: session, fresh: true, signal: AbortSignal.timeout(8000) });

export const signOutRequest = () =>
  api('/v1/auth/signout', { method: 'POST', schema: empty, signal: AbortSignal.timeout(8000) });
