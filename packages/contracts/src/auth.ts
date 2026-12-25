import { z } from 'zod';
import { AreaId } from './areas';
import { Category } from './listing';

/*
 * Sign-in and sign-up shapes, the same as the Django API's identity serializers.
 * A new account is always created through a verified phone, a verified email or Google.
 */

export const OtpChannel = z.enum(['sms', 'email']);
export type OtpChannel = z.infer<typeof OtpChannel>;

export const OtpRequest = z.object({
  channel: OtpChannel,
  /** A Bangladesh mobile number as 11 Latin digits, or an email address. */
  to: z.string().min(3).max(254),
});
export type OtpRequest = z.infer<typeof OtpRequest>;

export const OtpRequested = z.object({
  /** Seconds until the code stops working. */
  expiresIn: z.number().int().positive(),
  /** Seconds until another code may be sent. */
  resendIn: z.number().int().nonnegative(),
});
export type OtpRequested = z.infer<typeof OtpRequested>;

export const OtpVerify = OtpRequest.extend({ code: z.string().regex(/^\d{6}$/) });
export type OtpVerify = z.infer<typeof OtpVerify>;

export const PasswordLogin = z.object({ email: z.email(), password: z.string().min(1).max(200) });
export type PasswordLogin = z.infer<typeof PasswordLogin>;

/** The ways in that this server has set up, in the order to offer them. */
export const signInMethods = ['sms', 'google', 'email'] as const;
export const SignInMethod = z.enum(signInMethods);
export type SignInMethod = z.infer<typeof SignInMethod>;
export const SignInMethods = z.object({ methods: z.array(SignInMethod) });

/** Google's page to open, where the person chooses an account. */
export const SocialStarted = z.object({ url: z.url() });

export const intents = ['find', 'list', 'both'] as const;
export const Intent = z.enum(intents);
export type Intent = z.infer<typeof Intent>;

/** Asked only to match women-only and men-only seats; "unsaid" is a full answer. */
export const genders = ['woman', 'man', 'unsaid'] as const;
export const Gender = z.enum(genders);
export type Gender = z.infer<typeof Gender>;

export const occupations = ['student', 'job', 'other'] as const;
export const Occupation = z.enum(occupations);
export type Occupation = z.infer<typeof Occupation>;

export const moveIns = ['now', 'next-month', 'later'] as const;
export const MoveIn = z.enum(moveIns);
export type MoveIn = z.infer<typeof MoveIn>;

export const nameMax = 40;
export const institutionMax = 80;

/** Sign-up step "About you". Adults only during the pilot (master plan §13.2). */
export const ProfileInput = z.object({
  firstName: z.string().trim().min(1).max(nameMax),
  lastName: z.string().trim().max(nameMax),
  intent: Intent,
  gender: Gender,
  occupation: Occupation.nullable(),
  institution: z.string().trim().max(institutionMax).nullable(),
  adult: z.literal(true),
  terms: z.literal(true),
});
export type ProfileInput = z.infer<typeof ProfileInput>;

/** Sign-up step "What you're looking for". Every part may stay empty ("Skip for now"). */
export const PreferencesInput = z.object({
  categories: z.array(Category),
  areas: z.array(AreaId),
  maxBudget: z.number().int().positive().nullable(),
  moveIn: MoveIn.nullable(),
});
export type PreferencesInput = z.infer<typeof PreferencesInput>;

/** What a person told us about themselves; only they can read it (their account page). */
export const AccountDetails = z.object({
  firstName: z.string(),
  lastName: z.string(),
  intent: Intent.nullable(),
  gender: Gender.nullable(),
  occupation: Occupation.nullable(),
  institution: z.string(),
  /** The language of messages we send them. */
  language: z.enum(['bn', 'en']),
  phoneMasked: z.string().nullable(),
  email: z.string().nullable(),
  /** Signs in with a Google account. */
  google: z.boolean(),
  since: z.iso.datetime({ offset: true }),
  version: z.number().int().positive(),
  preferences: PreferencesInput,
  /** The search those answers describe, encoded; empty when they gave none. */
  search: z.string(),
});
export type AccountDetails = z.infer<typeof AccountDetails>;

/** A change to those details. The version it was read at must still be the current one. */
export const AccountEdit = ProfileInput.omit({ adult: true, terms: true }).extend({
  language: AccountDetails.shape.language,
  version: z.number().int().positive(),
});
export type AccountEdit = z.infer<typeof AccountEdit>;

export const staffSections = [
  'overview',
  'places',
  'reports',
  'questions',
  'stories',
  'people',
  'money',
  'log',
] as const;
export const StaffSection = z.enum(staffSections);
export type StaffSection = z.infer<typeof StaffSection>;

export const SessionUser = z.object({
  id: z.string(),
  firstName: z.string().nullable(),
  /** Optional public thumbnail supplied by the account holder. */
  avatarPath: z
    .string()
    .regex(/^\/media\/avatars\/[a-z0-9_-]+\.(?:webp|avif|jpe?g|png)$/i)
    .nullish(),
  /** Masked for display ("017•••••678"); the full number never comes back to the browser. */
  phoneMasked: z.string().nullable(),
  email: z.string().nullable(),
  intent: Intent.nullable(),
  /** False until "About you" is saved: the app sends the person back there. */
  profileComplete: z.boolean(),
  /** Their own search, encoded (see AccountDetails): where "Find a place" opens for them. */
  search: z.string(),
  /** The console sections they may open; every staff call checks the permission again. */
  staff: z.array(StaffSection),
});
export type SessionUser = z.infer<typeof SessionUser>;

export const Session = z.object({ user: SessionUser.nullable() });
export type Session = z.infer<typeof Session>;

export const SignedIn = z.object({ user: SessionUser, isNew: z.boolean() });
export type SignedIn = z.infer<typeof SignedIn>;

export const ProfileSaved = z.object({ user: SessionUser });

/** A 204 No Content answer. */
export const NoContent = z.object({});

/**
 * Stable error codes (RFC 9457 problem+json `code`). The UI shows one message per code in
 * both languages, so the API never has to send display text.
 */
export const authErrorCodes = [
  'INVALID_INPUT',
  'WRONG_CODE',
  'CODE_EXPIRED',
  'SECOND_STEP_NEEDED',
  'TOO_MANY_ATTEMPTS',
  'RATE_LIMITED',
  'INVALID_CREDENTIALS',
  'ACCOUNT_SUSPENDED',
  'PROVIDER_CANCELLED',
  'PROVIDER_FAILED',
  'EMAIL_NOT_VOUCHED',
] as const;
export type AuthErrorCode = (typeof authErrorCodes)[number];
