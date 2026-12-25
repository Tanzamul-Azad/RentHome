import { z } from 'zod';
import { Intent } from './auth';
import { PlaceGlimpse } from './staff';
import { Story } from './story';

/* The rest of the admin console (/v1/staff/…): the overview, people, money and the log. */

const at = z.iso.datetime({ offset: true });
const count = z.number().int().nonnegative();
/** The cursor for older rows; null at the end. */
const next = z.number().int().nullable();

const Queue = z.object({ waiting: count, oldest: at.nullable() });
export const queueNames = ['places', 'reports', 'questions', 'stories'] as const;
export type QueueName = (typeof queueNames)[number];

export const dayCounts = ['people', 'places', 'chats', 'searches'] as const;
export type DayCount = (typeof dayCounts)[number];

export const Overview = z.object({
  queues: z.object({ places: Queue, reports: Queue, questions: Queue, stories: Queue }),
  people: count,
  /** Places renters can find now. */
  places: count,
  /** The last four weeks, oldest first. */
  days: z.array(
    z.object({ day: z.iso.date(), people: count, places: count, chats: count, searches: count }),
  ),
});
export type Overview = z.infer<typeof Overview>;

export const placeStates = ['live', 'off', 'waiting', 'sent_back', 'draft'] as const;
export type PlaceState = (typeof placeStates)[number];

export const DirectoryPlace = z.object({
  id: z.string(),
  place: PlaceGlimpse,
  lister: z.string(),
  listerName: z.string().nullable(),
  state: z.enum(placeStates),
  rent: count.nullable(),
  serviceCharge: count.nullable(),
  utilitiesEstimate: count.nullable(),
  confirmedAt: at.nullable(),
  createdAt: at,
  openReports: count,
});
export type DirectoryPlace = z.infer<typeof DirectoryPlace>;
export const Directory = z.object({ places: z.array(DirectoryPlace), total: count });

export const StaffQuestion = z.object({
  reference: z.string(),
  topic: z.string(),
  text: z.string(),
  /** An email address or a phone number, as they typed it. */
  replyTo: z.string(),
  language: z.enum(['bn', 'en']),
  account: z.string().nullable(),
  answer: z.string(),
  createdAt: at,
  answeredAt: at.nullable(),
});
export type StaffQuestion = z.infer<typeof StaffQuestion>;
export const StaffQuestions = z.object({ questions: z.array(StaffQuestion), waiting: count });
/** `emailed` false: nobody was written to, so staff call the person. */
export const Answered = z.object({ question: StaffQuestion, emailed: z.boolean() });

export const storyStatuses = ['waiting', 'published', 'declined'] as const;
export type StoryStatus = (typeof storyStatuses)[number];
export const StaffStory = Story.extend({
  status: z.enum(storyStatuses),
  account: z.string(),
  writtenAt: at,
});
export type StaffStory = z.infer<typeof StaffStory>;
export const StaffStories = z.object({ stories: z.array(StaffStory), waiting: count });

export const personGroups = ['all', 'owners', 'suspended', 'staff'] as const;
export type PersonGroup = (typeof personGroups)[number];

export const staffRoles = ['none', 'Reviewer', 'Finance', 'Support', 'admin'] as const;
export const StaffRole = z.enum(staffRoles);
export type StaffRole = z.infer<typeof StaffRole>;

export const Person = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  intent: Intent.nullable(),
  phoneMasked: z.string().nullable(),
  emailMasked: z.string().nullable(),
  since: at,
  suspended: z.boolean(),
  role: StaffRole,
});
export type Person = z.infer<typeof Person>;
export const People = z.object({ people: z.array(Person), total: count });

export const accountEvents = [
  'signed_in',
  'sign_in_failed',
  'locked',
  'signed_out',
  'suspended',
  'restored',
  'deleted',
] as const;

export const AccountEvent = z.object({
  id: z.number().int(),
  at,
  account: z.string(),
  kind: z.enum(accountEvents),
  method: z.string(),
  /** A network prefix, never a full address. */
  network: z.string(),
});
export type AccountEvent = z.infer<typeof AccountEvent>;

export const PersonDetail = Person.extend({
  /** Deleted by the person: only the id and what we recorded about it are left. */
  erased: z.boolean(),
  occupation: z.string().nullable(),
  profileComplete: z.boolean(),
  google: z.boolean(),
  history: z.array(AccountEvent),
  /** What the member of staff asking may do to this account. */
  mayChangeAccess: z.boolean(),
  mayChangeRole: z.boolean(),
});
export type PersonDetail = z.infer<typeof PersonDetail>;

export const PersonContact = z.object({
  phone: z.string().nullable(),
  email: z.string().nullable(),
});
export type PersonContact = z.infer<typeof PersonContact>;

export const SignIns = z.object({
  events: z.array(AccountEvent.extend({ name: z.string().nullable() })),
  next,
});
export type SignIns = z.infer<typeof SignIns>;

export const moneyCategories = {
  income: ['pro', 'boost', 'board', 'sponsor', 'other'],
  expense: ['hosting', 'messages', 'visits', 'marketing', 'people', 'other'],
} as const;
export type MoneyKind = keyof typeof moneyCategories;
export type MoneyCategory = (typeof moneyCategories)[MoneyKind][number];
export const moneyMethods = ['bkash', 'nagad', 'bank', 'card', 'cash'] as const;
export type MoneyMethod = (typeof moneyMethods)[number];

const kind = z.enum(['income', 'expense']);
const category = z.enum([...moneyCategories.income, ...moneyCategories.expense]);
const month = z.string().regex(/^\d{4}-\d{2}$/);

export const MoneyInput = z.object({
  kind,
  category,
  /** Whole taka. */
  amount: z.number().int().min(1).max(10_000_000),
  method: z.enum(moneyMethods),
  note: z.string().max(200),
  happenedOn: z.iso.date(),
});
export type MoneyInput = z.infer<typeof MoneyInput>;

export const MoneyEntry = MoneyInput.extend({
  reference: z.string(),
  /** The entry this one undoes; it is taken away from the totals. */
  reverses: z.string().nullable(),
  /** Undone by a later entry. */
  reversed: z.boolean(),
  by: z.string().nullable(),
});
export type MoneyEntry = z.infer<typeof MoneyEntry>;

const MonthTotal = z.object({ month, income: z.number().int(), expense: z.number().int() });
export type MonthTotal = z.infer<typeof MonthTotal>;

export const MoneyBook = MonthTotal.extend({
  categories: z.array(z.object({ kind, category, amount: z.number().int() })),
  /** This month and the five before it, oldest first. */
  months: z.array(MonthTotal),
  entries: z.array(MoneyEntry),
});
export type MoneyBook = z.infer<typeof MoneyBook>;

/** The second step of a staff sign-in: a code from an authenticator app. */
export const SecondStep = z.object({
  passed: z.boolean(),
  /** An app is already set up, so only a code is asked for. */
  ready: z.boolean(),
  /** The app's key, as text and as an otpauth:// address for the QR code. Null once it is set up. */
  key: z.string().nullable(),
  link: z.string().nullable(),
});
export type SecondStep = z.infer<typeof SecondStep>;

export const staffActions = [
  'place_approved',
  'place_sent_back',
  'place_taken_down',
  'place_checked',
  'report_actioned',
  'report_dismissed',
  'question_answered',
  'story_published',
  'story_declined',
  'person_suspended',
  'person_restored',
  'contact_seen',
  'role_changed',
  'second_step_set',
  'second_step_reset',
  'money_recorded',
  'money_reversed',
  'admin_changed',
] as const;
export type StaffAction = (typeof staffActions)[number];

export const StaffLog = z.object({
  entries: z.array(
    z.object({
      id: z.number().int(),
      at,
      /** Empty for a command run on the server. */
      actor: z.string(),
      actorName: z.string().nullable(),
      action: z.enum(staffActions),
      target: z.string(),
      /** Who it was about, when that is a person with an account. */
      targetName: z.string().nullable(),
      note: z.string(),
    }),
  ),
  next,
});
export type StaffLog = z.infer<typeof StaffLog>;
