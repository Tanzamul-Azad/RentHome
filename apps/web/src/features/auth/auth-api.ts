import {
  AccountDetails,
  OtpRequested,
  ProfileSaved,
  SignedIn,
  SocialStarted,
  type OtpChannel,
  type PreferencesInput,
  type ProfileInput,
} from '@findspace/contracts';
import { api } from '@/lib/api';

/** The sign-in endpoints (PAGES_PLAN §2.4). Each write takes the caller's Idempotency-Key. */

export const requestCode = (channel: OtpChannel, to: string, idempotencyKey: string) =>
  api('/v1/auth/otp/request', {
    method: 'POST',
    body: { channel, to },
    schema: OtpRequested,
    idempotencyKey,
  });

export const verifyCode = (channel: OtpChannel, to: string, code: string, idempotencyKey: string) =>
  api('/v1/auth/otp/verify', {
    method: 'POST',
    body: { channel, to, code },
    schema: SignedIn,
    idempotencyKey,
  });

export const signInWithPassword = (email: string, password: string, idempotencyKey: string) =>
  api('/v1/auth/password', {
    method: 'POST',
    body: { email, password },
    schema: SignedIn,
    idempotencyKey,
  });

export const saveProfile = (profile: ProfileInput, idempotencyKey: string) =>
  api('/v1/me/profile', { method: 'POST', body: profile, schema: ProfileSaved, idempotencyKey });

export const savePreferences = (preferences: PreferencesInput, idempotencyKey: string) =>
  api('/v1/me/preferences', {
    method: 'POST',
    body: preferences,
    schema: AccountDetails,
    idempotencyKey,
  });

/** Opens a Google sign-in; the browser then goes to the address in the answer. */
export const startGoogle = (next: string, idempotencyKey: string) =>
  api('/v1/auth/social/google', {
    method: 'POST',
    body: { next },
    schema: SocialStarted,
    idempotencyKey,
  });
