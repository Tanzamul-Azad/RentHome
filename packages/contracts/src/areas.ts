import { z } from 'zod';

/*
 * Public geography: Dhaka's rental areas, each with the parts people name. A block (one part) is
 * the most precise location the public UI ever shows. The API has the same table
 * (apps/api/modules/geo/migrations); its tests compare the two.
 */

export interface LocalName {
  bn: string;
  en: string;
}

const areaNames = {
  dhanmondi: { bn: 'ধানমন্ডি', en: 'Dhanmondi' },
  mohammadpur: { bn: 'মোহাম্মদপুর', en: 'Mohammadpur' },
  mirpur: { bn: 'মিরপুর', en: 'Mirpur' },
  uttara: { bn: 'উত্তরা', en: 'Uttara' },
  bashundhara: { bn: 'বসুন্ধরা', en: 'Bashundhara' },
  rampura: { bn: 'রামপুরা', en: 'Rampura' },
  banasree: { bn: 'বনশ্রী', en: 'Banasree' },
  aftabnagar: { bn: 'আফতাবনগর', en: 'Aftabnagar' },
  badda: { bn: 'বাড্ডা', en: 'Badda' },
  gulshan: { bn: 'গুলশান', en: 'Gulshan' },
  banani: { bn: 'বনানী', en: 'Banani' },
  mohakhali: { bn: 'মহাখালী', en: 'Mohakhali' },
  farmgate: { bn: 'ফার্মগেট', en: 'Farmgate' },
  moghbazar: { bn: 'মগবাজার', en: 'Moghbazar' },
  malibagh: { bn: 'মালিবাগ', en: 'Malibagh' },
  khilgaon: { bn: 'খিলগাঁও', en: 'Khilgaon' },
  motijheel: { bn: 'মতিঝিল', en: 'Motijheel' },
  azimpur: { bn: 'আজিমপুর', en: 'Azimpur' },
  'old-dhaka': { bn: 'পুরান ঢাকা', en: 'Old Dhaka' },
  jatrabari: { bn: 'যাত্রাবাড়ী', en: 'Jatrabari' },
  khilkhet: { bn: 'খিলক্ষেত', en: 'Khilkhet' },
} satisfies Record<string, LocalName>;

export type AreaId = keyof typeof areaNames;
export const areas: Record<AreaId, LocalName> = areaNames;
export const areaIds = Object.keys(areaNames) as [AreaId, ...AreaId[]];
export const AreaId = z.enum(areaIds);

/** Block, area, name, and rough centre as [lng, lat]. */
const blockTable = {
  dhanmondi: ['dhanmondi', 'ধানমন্ডি', 'Dhanmondi', [90.3746, 23.7479]],
  'dhanmondi-27': ['dhanmondi', 'ধানমন্ডি ২৭', 'Dhanmondi 27', [90.3714, 23.7541]],
  jigatola: ['dhanmondi', 'জিগাতলা', 'Jigatola', [90.372, 23.7403]],
  kalabagan: ['dhanmondi', 'কলাবাগান', 'Kalabagan', [90.3832, 23.7471]],
  mohammadpur: ['mohammadpur', 'মোহাম্মদপুর', 'Mohammadpur', [90.3632, 23.7637]],
  lalmatia: ['mohammadpur', 'লালমাটিয়া', 'Lalmatia', [90.3685, 23.7558]],
  adabor: ['mohammadpur', 'আদাবর', 'Adabor', [90.3543, 23.7708]],
  shyamoli: ['mohammadpur', 'শ্যামলী', 'Shyamoli', [90.3654, 23.7744]],
  'mirpur-1': ['mirpur', 'মিরপুর ১', 'Mirpur 1', [90.3523, 23.8019]],
  'mirpur-2': ['mirpur', 'মিরপুর ২', 'Mirpur 2', [90.3585, 23.805]],
  'mirpur-10': ['mirpur', 'মিরপুর ১০', 'Mirpur 10', [90.3683, 23.8084]],
  'mirpur-11': ['mirpur', 'মিরপুর ১১', 'Mirpur 11', [90.3721, 23.8179]],
  pallabi: ['mirpur', 'পল্লবী', 'Pallabi', [90.358, 23.825]],
  kazipara: ['mirpur', 'কাজীপাড়া', 'Kazipara', [90.3726, 23.7992]],
  shewrapara: ['mirpur', 'শেওড়াপাড়া', 'Shewrapara', [90.3752, 23.7924]],
  'uttara-4': ['uttara', 'উত্তরা সেক্টর ৪', 'Uttara Sector 4', [90.4013, 23.8597]],
  'uttara-7': ['uttara', 'উত্তরা সেক্টর ৭', 'Uttara Sector 7', [90.3967, 23.8748]],
  'uttara-11': ['uttara', 'উত্তরা সেক্টর ১১', 'Uttara Sector 11', [90.3883, 23.8737]],
  'uttara-14': ['uttara', 'উত্তরা সেক্টর ১৪', 'Uttara Sector 14', [90.3829, 23.8681]],
  bashundhara: ['bashundhara', 'বসুন্ধরা আবাসিক', 'Bashundhara R/A', [90.4368, 23.8189]],
  kuril: ['bashundhara', 'কুড়িল', 'Kuril', [90.4221, 23.8181]],
  nadda: ['bashundhara', 'নদ্দা', 'Nadda', [90.4195, 23.8104]],
  'east-rampura': ['rampura', 'পূর্ব রামপুরা', 'East Rampura', [90.4232, 23.7618]],
  'west-rampura': ['rampura', 'পশ্চিম রামপুরা', 'West Rampura', [90.4168, 23.7642]],
  ulon: ['rampura', 'উলন', 'Ulon', [90.4262, 23.7676]],
  'banasree-c': ['banasree', 'বনশ্রী ব্লক সি', 'Banasree Block C', [90.434, 23.7622]],
  'banasree-f': ['banasree', 'বনশ্রী ব্লক এফ', 'Banasree Block F', [90.4398, 23.759]],
  meradia: ['banasree', 'মেরাদিয়া', 'Meradia', [90.4365, 23.7557]],
  aftabnagar: ['aftabnagar', 'আফতাবনগর', 'Aftabnagar', [90.444, 23.769]],
  'north-badda': ['badda', 'উত্তর বাড্ডা', 'North Badda', [90.4279, 23.7854]],
  'merul-badda': ['badda', 'মেরুল বাড্ডা', 'Merul Badda', [90.4261, 23.7722]],
  vatara: ['badda', 'ভাটারা', 'Vatara', [90.4246, 23.7986]],
  'gulshan-1': ['gulshan', 'গুলশান ১', 'Gulshan 1', [90.4154, 23.78]],
  'gulshan-2': ['gulshan', 'গুলশান ২', 'Gulshan 2', [90.4137, 23.7947]],
  baridhara: ['gulshan', 'বারিধারা', 'Baridhara', [90.4203, 23.8034]],
  banani: ['banani', 'বনানী', 'Banani', [90.4077, 23.7903]],
  mohakhali: ['mohakhali', 'মহাখালী', 'Mohakhali', [90.4046, 23.7795]],
  niketan: ['mohakhali', 'নিকেতন', 'Niketan', [90.4098, 23.7733]],
  farmgate: ['farmgate', 'ফার্মগেট', 'Farmgate', [90.3871, 23.759]],
  tejgaon: ['farmgate', 'তেজগাঁও', 'Tejgaon', [90.3913, 23.7628]],
  'green-road': ['farmgate', 'গ্রিন রোড', 'Green Road', [90.3887, 23.7545]],
  moghbazar: ['moghbazar', 'মগবাজার', 'Moghbazar', [90.4057, 23.7492]],
  eskaton: ['moghbazar', 'ইস্কাটন', 'Eskaton', [90.3994, 23.7457]],
  malibagh: ['malibagh', 'মালিবাগ', 'Malibagh', [90.4138, 23.7471]],
  shantinagar: ['malibagh', 'শান্তিনগর', 'Shantinagar', [90.4139, 23.7385]],
  khilgaon: ['khilgaon', 'খিলগাঁও', 'Khilgaon', [90.4233, 23.7507]],
  basabo: ['khilgaon', 'বাসাবো', 'Basabo', [90.4319, 23.7415]],
  motijheel: ['motijheel', 'মতিঝিল', 'Motijheel', [90.4212, 23.7273]],
  arambagh: ['motijheel', 'আরামবাগ', 'Arambagh', [90.4198, 23.7308]],
  azimpur: ['azimpur', 'আজিমপুর', 'Azimpur', [90.3835, 23.7253]],
  lalbagh: ['azimpur', 'লালবাগ', 'Lalbagh', [90.3882, 23.7188]],
  wari: ['old-dhaka', 'ওয়ারী', 'Wari', [90.4154, 23.7187]],
  gendaria: ['old-dhaka', 'গেন্ডারিয়া', 'Gendaria', [90.4241, 23.7029]],
  jatrabari: ['jatrabari', 'যাত্রাবাড়ী', 'Jatrabari', [90.4338, 23.7094]],
  khilkhet: ['khilkhet', 'খিলক্ষেত', 'Khilkhet', [90.4248, 23.8317]],
  nikunja: ['khilkhet', 'নিকুঞ্জ', 'Nikunja', [90.4172, 23.8323]],
} satisfies Record<string, [AreaId, string, string, [number, number]]>;

export type BlockId = keyof typeof blockTable;
export const blockIds = Object.keys(blockTable) as [BlockId, ...BlockId[]];
export const BlockId = z.enum(blockIds);

export interface Block {
  id: BlockId;
  area: AreaId;
  name: LocalName;
  /** Block centroid, [lng, lat]. Approximate on purpose. */
  center: readonly [number, number];
}

export const blocks = Object.fromEntries(
  blockIds.map((id): [BlockId, Block] => {
    const [area, bn, en, center] = blockTable[id];
    return [id, { id, area, name: { bn, en }, center }];
  }),
) as Record<BlockId, Block>;

/** A block with the area it is in: "Jigatola, Dhanmondi", but only "Dhanmondi 27". */
export function placeName(id: BlockId, locale: keyof LocalName): string {
  const name = blocks[id].name[locale];
  const area = areas[blocks[id].area][locale];
  return name.includes(area) ? name : `${name}, ${area}`;
}

/** Where an area's name stands on a map, [lng, lat]: its namesake block, or the middle of its blocks. */
export function areaCenter(area: AreaId): [number, number] {
  const all = Object.values(blocks);
  const namesake = all.find((block) => block.id === area);
  if (namesake) return [...namesake.center];
  const inside = all.filter((block) => block.area === area);
  const mean = (axis: 0 | 1) =>
    inside.reduce((sum, { center }) => sum + center[axis], 0) / inside.length;
  return [mean(0), mean(1)];
}
