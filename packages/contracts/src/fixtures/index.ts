import type { ListingDetail } from '../detail';
import type { ListingCard } from '../listing';
import { generateListings } from './generated';

/**
 * Synthetic listings for building the UI before the API exists.
 * Photos are Unsplash stock as placeholders; real listings only ever use photos taken on site.
 * Times are offsets from `now`, so freshness stays realistic on any day.
 */
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=1200&q=80&auto=format&fit=crop`;

export type Seed = Omit<ListingCard, 'confirmedAt' | 'checks'> & {
  confirmedAgo: number;
  checks: { kind: ListingCard['checks'][number]['kind']; ago: number }[];
};

const curated: Seed[] = [
  {
    id: 's-101',
    category: 'seat',
    block: 'east-rampura',
    gender: 'female',
    rent: 5500,
    serviceCharge: 500,
    utilitiesEstimate: 600,
    advanceMonths: 2,
    commute: { minutes: 12, to: 'ewu' },
    features: ['gas_line', 'wifi'],
    photoUrl: photo('1725779333925-1df900a8e1bb'),
    confirmedAgo: 2 * HOUR,
    checks: [
      { kind: 'owner_permission', ago: 4 * DAY },
      { kind: 'photos_on_site', ago: 4 * DAY },
    ],
  },
  {
    id: 's-102',
    category: 'room',
    block: 'west-rampura',
    gender: 'any',
    rent: 8500,
    serviceCharge: 800,
    utilitiesEstimate: 1200,
    advanceMonths: 2,
    commute: { minutes: 25, to: 'gulshan1' },
    features: ['ips', 'lift', 'gas_line'],
    photoUrl: photo('1697899131342-2f311347f1c5'),
    confirmedAgo: 5 * HOUR,
    checks: [
      { kind: 'owner_permission', ago: 9 * DAY },
      { kind: 'site_visit', ago: 6 * DAY },
    ],
  },
  {
    id: 's-103',
    category: 'mess',
    block: 'ulon',
    gender: 'male',
    rent: 4300,
    serviceCharge: 0,
    utilitiesEstimate: 400,
    advanceMonths: 1,
    commute: { minutes: 18, to: 'ewu' },
    features: ['meals', 'gas_line'],
    photoUrl: photo('1784886330082-a628b99fae8a'),
    confirmedAgo: 9 * HOUR,
    checks: [{ kind: 'site_visit', ago: 3 * DAY }],
  },
  {
    id: 's-104',
    category: 'seat',
    block: 'banasree-c',
    gender: 'female',
    rent: 6000,
    serviceCharge: 500,
    utilitiesEstimate: null,
    advanceMonths: 2,
    commute: { minutes: 15, to: 'ewu' },
    features: ['ips', 'wifi'],
    photoUrl: photo('1722607760671-0b3555fe53eb'),
    confirmedAgo: 20 * HOUR,
    checks: [
      { kind: 'owner_permission', ago: 5 * DAY },
      { kind: 'phone', ago: 5 * DAY },
    ],
  },
  {
    id: 's-105',
    category: 'room',
    block: 'banasree-f',
    gender: 'any',
    rent: 9200,
    serviceCharge: 1000,
    utilitiesEstimate: 1500,
    advanceMonths: null,
    commute: { minutes: 35, to: 'motijheel' },
    features: ['lift', 'ips', 'gas_line'],
    photoUrl: photo('1622751050423-603a73f1d0bf'),
    confirmedAgo: 30 * HOUR,
    checks: [{ kind: 'photos_on_site', ago: 2 * DAY }],
  },
  {
    id: 's-106',
    category: 'seat',
    block: 'aftabnagar',
    gender: 'female',
    rent: 6500,
    serviceCharge: 0,
    utilitiesEstimate: 500,
    advanceMonths: 1,
    commute: { minutes: 6, to: 'ewu' },
    features: ['meals', 'wifi'],
    photoUrl: photo('1787784543094-38d1ad52db3a'),
    confirmedAgo: 1 * HOUR,
    checks: [
      { kind: 'site_visit', ago: 1 * DAY },
      { kind: 'owner_permission', ago: 8 * DAY },
    ],
  },
  {
    id: 's-107',
    category: 'mess',
    block: 'east-rampura',
    gender: 'female',
    rent: 4800,
    serviceCharge: 300,
    utilitiesEstimate: 350,
    advanceMonths: 1,
    commute: { minutes: 14, to: 'ewu' },
    features: ['meals', 'gas_line'],
    photoUrl: photo('1722607760671-0b3555fe53eb'),
    confirmedAgo: 2 * DAY,
    checks: [{ kind: 'owner_permission', ago: 10 * DAY }],
  },
  {
    id: 's-108',
    category: 'flat',
    block: 'banasree-c',
    gender: 'any',
    rent: 18000,
    serviceCharge: 2000,
    utilitiesEstimate: 2500,
    advanceMonths: 2,
    commute: { minutes: 40, to: 'motijheel' },
    features: ['lift', 'gas_line', 'ips'],
    photoUrl: photo('1697899131342-2f311347f1c5'),
    confirmedAgo: 2 * DAY + 10 * HOUR,
    checks: [
      { kind: 'owner_permission', ago: 12 * DAY },
      { kind: 'site_visit', ago: 11 * DAY },
    ],
  },
  {
    id: 's-109',
    category: 'room',
    block: 'aftabnagar',
    gender: 'male',
    rent: 7800,
    serviceCharge: 500,
    utilitiesEstimate: 900,
    advanceMonths: 2,
    commute: { minutes: 8, to: 'ewu' },
    features: ['ips', 'wifi'],
    photoUrl: photo('1622751050423-603a73f1d0bf'),
    confirmedAgo: 12 * HOUR,
    checks: [
      { kind: 'photos_on_site', ago: 3 * DAY },
      { kind: 'phone', ago: 3 * DAY },
    ],
  },
];

const covers = [...new Set(curated.map((seed) => seed.photoUrl))];
const generated = generateListings(covers);
const seeds: Seed[] = [...curated, ...generated.seeds];

export function sampleListings(now: Date): ListingCard[] {
  const at = (ago: number) => new Date(now.getTime() - ago).toISOString();
  return seeds.map(({ confirmedAgo, checks, ...rest }) => ({
    ...rest,
    confirmedAt: at(confirmedAgo),
    checks: checks.map(({ kind, ago }) => ({ kind, at: at(ago) })),
  }));
}

export type Extra = Omit<ListingDetail, keyof ListingCard | 'photos' | 'availableFrom'> & {
  /** Extra photos after the cover, from the gallery pool. */
  more: (keyof typeof pool)[];
  availableInDays: number;
};

const pool = {
  building: photo('1794646255627-f556214ee834'),
  view: photo('1741243412498-ac2a2bf9728b'),
  laundry: photo('1732347211762-7dcb2f1a5fc8'),
  roof: photo('1794862545413-be2796a20a86'),
  windows: photo('1794645865475-75989c17589c'),
} as const;

const poolKind: Record<keyof typeof pool, ListingDetail['photos'][number]['kind']> = {
  building: 'building',
  view: 'view',
  laundry: 'common',
  roof: 'common',
  windows: 'building',
};

const name = (bn: string, en: string) => ({ bn, en });

const extras: Record<string, Extra> = {
  ...generated.extras,
  's-101': {
    floor: 4,
    floors: 6,
    bathroom: 'shared',
    roomShare: 2,
    sizeSqft: null,
    minStayMonths: 6,
    gateClosesAt: '22:30',
    rules: ['no_smoking', 'guests_daytime', 'cooking_allowed'],
    lister: {
      kind: 'owner',
      firstName: name('রাশিদা', 'Rashida'),
      sinceYear: 2026,
      repliesWithinHours: 3,
    },
    commutes: [
      { to: 'ewu', minutes: 12, mode: 'rickshaw' },
      { to: 'gulshan1', minutes: 30, mode: 'bus' },
    ],
    more: ['building', 'laundry', 'view'],
    availableInDays: 0,
  },
  's-102': {
    floor: 6,
    floors: 9,
    bathroom: 'attached',
    roomShare: null,
    sizeSqft: 140,
    minStayMonths: 6,
    gateClosesAt: '23:00',
    rules: ['no_smoking', 'cooking_allowed'],
    lister: {
      kind: 'manager',
      firstName: name('তানভীর', 'Tanvir'),
      sinceYear: 2026,
      repliesWithinHours: 6,
    },
    commutes: [
      { to: 'gulshan1', minutes: 25, mode: 'bus' },
      { to: 'ewu', minutes: 14, mode: 'rickshaw' },
    ],
    more: ['view', 'building', 'windows'],
    availableInDays: 5,
  },
  's-103': {
    floor: 2,
    floors: 5,
    bathroom: 'shared',
    roomShare: 3,
    sizeSqft: null,
    minStayMonths: 3,
    gateClosesAt: '23:00',
    rules: ['no_smoking', 'quiet_hours'],
    lister: {
      kind: 'manager',
      firstName: name('জসিম', 'Jashim'),
      sinceYear: 2026,
      repliesWithinHours: 2,
    },
    commutes: [
      { to: 'ewu', minutes: 18, mode: 'walk' },
      { to: 'motijheel', minutes: 40, mode: 'bus' },
    ],
    more: ['building', 'roof'],
    availableInDays: 0,
  },
  's-104': {
    floor: 3,
    floors: 6,
    bathroom: 'attached',
    roomShare: 2,
    sizeSqft: null,
    minStayMonths: 6,
    gateClosesAt: '22:00',
    rules: ['no_smoking', 'guests_daytime', 'no_pets'],
    lister: {
      kind: 'owner',
      firstName: name('নাসরিন', 'Nasrin'),
      sinceYear: 2026,
      repliesWithinHours: 4,
    },
    commutes: [{ to: 'ewu', minutes: 15, mode: 'rickshaw' }],
    more: ['windows', 'laundry'],
    availableInDays: 10,
  },
  's-105': {
    floor: 7,
    floors: 10,
    bathroom: 'attached',
    roomShare: null,
    sizeSqft: 160,
    minStayMonths: 12,
    gateClosesAt: null,
    rules: ['no_smoking', 'cooking_allowed'],
    lister: {
      kind: 'owner',
      firstName: name('মাহমুদ', 'Mahmud'),
      sinceYear: 2026,
      repliesWithinHours: null,
    },
    commutes: [
      { to: 'motijheel', minutes: 35, mode: 'bus' },
      { to: 'ewu', minutes: 20, mode: 'rickshaw' },
    ],
    more: ['view', 'building'],
    availableInDays: 3,
  },
  's-106': {
    floor: 5,
    floors: 7,
    bathroom: 'shared',
    roomShare: 2,
    sizeSqft: null,
    minStayMonths: 6,
    gateClosesAt: '22:30',
    rules: ['no_smoking', 'guests_daytime', 'quiet_hours'],
    lister: {
      kind: 'manager',
      firstName: name('সাবরিনা', 'Sabrina'),
      sinceYear: 2026,
      repliesWithinHours: 1,
    },
    commutes: [
      { to: 'ewu', minutes: 6, mode: 'walk' },
      { to: 'gulshan1', minutes: 35, mode: 'bus' },
    ],
    more: ['roof', 'laundry', 'building'],
    availableInDays: 0,
  },
  's-107': {
    floor: 3,
    floors: 5,
    bathroom: 'shared',
    roomShare: 4,
    sizeSqft: null,
    minStayMonths: 3,
    gateClosesAt: '22:00',
    rules: ['no_smoking', 'guests_daytime'],
    lister: {
      kind: 'tenant',
      firstName: name('ফারহানা', 'Farhana'),
      sinceYear: 2026,
      repliesWithinHours: 5,
    },
    commutes: [{ to: 'ewu', minutes: 14, mode: 'rickshaw' }],
    more: ['laundry', 'windows'],
    availableInDays: 7,
  },
  's-108': {
    floor: 4,
    floors: 8,
    bathroom: 'attached',
    roomShare: null,
    sizeSqft: 950,
    minStayMonths: 12,
    gateClosesAt: null,
    rules: ['no_smoking', 'no_pets', 'cooking_allowed'],
    lister: {
      kind: 'owner',
      firstName: name('কামরুল', 'Kamrul'),
      sinceYear: 2026,
      repliesWithinHours: 8,
    },
    commutes: [
      { to: 'motijheel', minutes: 40, mode: 'bus' },
      { to: 'gulshan1', minutes: 30, mode: 'bus' },
    ],
    more: ['building', 'view', 'roof'],
    availableInDays: 20,
  },
  's-109': {
    floor: 2,
    floors: 6,
    bathroom: 'attached',
    roomShare: null,
    sizeSqft: 120,
    minStayMonths: 6,
    gateClosesAt: '23:30',
    rules: ['no_smoking', 'cooking_allowed'],
    lister: {
      kind: 'manager',
      firstName: name('রবিউল', 'Robiul'),
      sinceYear: 2026,
      repliesWithinHours: 3,
    },
    commutes: [{ to: 'ewu', minutes: 8, mode: 'walk' }],
    more: ['windows', 'building'],
    availableInDays: 2,
  },
};

// Match the Dhaka calendar used by the listing and the saved comparison, including after local midnight.
export function sampleAvailableFrom(id: string, now: Date) {
  const days = extras[id]?.availableInDays;
  return days === undefined
    ? null
    : new Date(now.getTime() + 6 * HOUR + days * DAY).toISOString().slice(0, 10);
}

/** One sample listing with its detail, or null when the id is unknown. */
export function sampleListing(id: string, now: Date): ListingDetail | null {
  const card = sampleListings(now).find((l) => l.id === id);
  const extra = extras[id];
  if (!card || !extra) return null;
  const { more, availableInDays, ...rest } = extra;
  const available = sampleAvailableFrom(id, now);
  if (!available) return null;
  return {
    ...card,
    ...rest,
    photos: [
      { url: card.photoUrl, kind: 'room' },
      ...more.map((key) => ({ url: pool[key], kind: poolKind[key] })),
    ],
    availableFrom: available,
  };
}

export const sampleListingIds = seeds.map((seed) => seed.id);
