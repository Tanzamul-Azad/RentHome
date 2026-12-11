import {
  NoContent,
  OtpRequested,
  ProfileSaved,
  SignedIn,
  type OtpChannel,
  type PreferencesInput,
  type ProfileInput,
  type SocialProvider,
} from '@renthome/contracts';
import { api, usingMocks } from '@/lib/api';

/** The sign-in endpoints (PAGES_PLAN §2.4). Each write takes the caller's Idempotency-Key. */

export const requestCode = (channel: OtpChannel, to: string, idempotencyKey: string) =>
  api('/v1/auth/otp/request', { method: 'POST', body: { channel, to }, schema: OtpRequested, idempotencyKey });

export const verifyCode = (channel: OtpChannel, to: string, code: string, idempotencyKey: string) =>
  api('/v1/auth/otp/verify', { method: 'POST', body: { channel, to, code }, schema: SignedIn, idempotencyKey });

export const signInWithPassword = (email: string, password: string, idempotencyKey: string) =>
  api('/v1/auth/password', { method: 'POST', body: { email, password }, schema: SignedIn, idempotencyKey });

export const saveProfile = (profile: ProfileInput, idempotencyKey: string) =>
  api('/v1/me/profile', { method: 'POST', body: profile, schema: ProfileSaved, idempotencyKey });

export const savePreferences = (preferences: PreferencesInput, idempotencyKey: string) =>
  api('/v1/me/preferences', { method: 'POST', body: preferences, schema: NoContent, idempotencyKey });

/**
 * Google and Facebook. With the real API the browser leaves for the provider and comes back to
 * `callback` (the API wraps django-allauth's provider redirect); the mock signs in at once.
 */
export async function startSocial(provider: SocialProvider, callback: string, idempotencyKey: string) {
  if (usingMocks) {
    return api(`/v1/auth/social/${provider}`, { method: 'POST', schema: SignedIn, idempotencyKey });
  }
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = `${process.env.NEXT_PUBLIC_API_URL ?? '/api'}/v1/auth/provider/redirect`;
  const fields = { provider, callback_url: callback, process: 'login' };
  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.append(input);
  }
  document.body.append(form);
  form.submit();
  return null;
}
