import { blockIds, blocks, type AreaId, type BlockId } from '../areas';
import type { CheckKind, Feature, ListingCard } from '../listing';
import type { Extra, Seed } from './index';
import { sampleCommutes } from './travel';

/*
 * More synthetic listings, so search has enough results to page through (20 per page). They come
 * from a fixed pseudo-random sequence: every build and every test sees the same places. Their
 * confirmations are all older than a day, so the curated listings stay the freshest ones (the
 * landing shows those).
 */

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const COUNT = 96;

/** Mulberry32: a tiny seeded generator. */
function sequence(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const names = [
  ['আয়েশা', 'Ayesha'],
  ['রফিক', 'Rafiq'],
  ['শাহানা', 'Shahana'],
  ['মিজান', 'Mizan'],
  ['নুসরাত', 'Nusrat'],
  ['হাবিব', 'Habib'],
  ['তাসলিমা', 'Taslima'],
  ['সোহেল', 'Sohel'],
] as const;

const rentRange: Record<ListingCard['category'], [number, number]> = {
  seat: [3800, 7000],
  mess: [3400, 5600],
  room: [6500, 12500],
  flat: [18000, 32000],
};

/** How rents differ between areas, roughly; the rest are 1. */
const rentLevel: Partial<Record<AreaId, number>> = {
  gulshan: 1.6,
  banani: 1.5,
  dhanmondi: 1.25,
  bashundhara: 1.15,
  uttara: 1.1,
  'old-dhaka': 0.9,
  jatrabari: 0.85,
};

export function generateListings(covers: string[]) {
  const next = sequence(2026);
  const pick = <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)]!;
  const between = (low: number, high: number, step: number) =>
    Math.round((low + next() * (high - low)) / step) * step;
  const chance = (p: number) => next() < p;

  const seeds: Seed[] = [];
  const extras: Record<string, Extra> = {};

  for (let i = 0; i < COUNT; i++) {
    const id = `s-${110 + i}`;
    const category = pick([
      'seat',
      'seat',
      'seat',
      'mess',
      'mess',
      'room',
      'room',
      'flat',
    ] as const);
    const block: BlockId = blockIds[i % blockIds.length]!;
    const shared = category === 'seat' || category === 'mess';
    const gender = shared ? pick(['female', 'male'] as const) : chance(0.8) ? 'any' : 'female';
    const [low, high] = rentRange[category];
    const flat = category === 'flat';
    const level = rentLevel[blocks[block].area] ?? 1;
    const commutes = sampleCommutes(block);
    const features = (['gas_line', 'ips', 'lift', 'meals', 'wifi'] as Feature[]).filter(
      (feature) =>
        feature === 'meals'
          ? category === 'mess' && chance(0.7)
          : chance(feature === 'lift' ? 0.3 : 0.5),
    );
    const confirmedAgo = between(26 * HOUR, 12 * DAY, HOUR);
    const checkKinds = (
      ['owner_permission', 'site_visit', 'photos_on_site', 'phone'] as CheckKind[]
    ).filter((kind, k) => k === 0 || chance(0.45));

    seeds.push({
      id,
      category,
      block,
      gender,
      rent: between(low * level, high * level, 100),
      serviceCharge: chance(0.1) ? null : pick(flat ? [1500, 2000, 2500] : [0, 300, 500, 800]),
      utilitiesEstimate: chance(0.18) ? null : between(flat ? 1500 : 300, flat ? 3000 : 1500, 100),
      advanceMonths: chance(0.06) ? null : flat ? pick([2, 3]) : pick([1, 2]),
      commute: { minutes: commutes[0]!.minutes, to: commutes[0]!.to },
      features,
      photoUrl: covers[i % covers.length]!,
      confirmedAgo,
      checks: checkKinds.map((kind) => ({ kind, ago: confirmedAgo + between(0, 5 * DAY, HOUR) })),
    });

    const [bn, en] = names[i % names.length]!;
    const floors = between(5, 10, 1);
    extras[id] = {
      floor: between(1, floors, 1),
      floors,
      bathroom: flat || chance(0.4) ? 'attached' : 'shared',
      roomShare: shared ? pick([2, 3, 4]) : null,
      sizeSqft: flat ? between(750, 1200, 50) : category === 'room' ? between(110, 170, 10) : null,
      minStayMonths: pick([3, 6, 12]),
      gateClosesAt: flat ? null : pick(['22:00', '22:30', '23:00']),
      rules: [
        'no_smoking',
        ...(chance(0.6) ? (['cooking_allowed'] as const) : []),
        ...(shared ? (['guests_daytime'] as const) : []),
      ],
      suits: [],
      amenities: [],
      calls: false,
      lister: {
        kind: pick(['owner', 'manager', 'tenant'] as const),
        firstName: { bn, en },
        sinceYear: 2026,
        repliesWithinHours: chance(0.2) ? null : between(1, 12, 1),
      },
      commutes,
      more: [pick(['building', 'windows'] as const), pick(['laundry', 'roof', 'view'] as const)],
      availableInDays: pick([0, 0, 3, 7, 14]),
    };
  }

  return { seeds, extras };
}
