import type { LocalName } from '@renthome/contracts';
import { fill, formatKm } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import type { HeroWhereText } from './hero-where';

/**
 * Rough centres of well-known Dhaka neighbourhoods, [longitude, latitude], used only to name
 * where a visitor is ("Near New Market"). The visitor's position never leaves the browser.
 */
export const dhakaPlaces: { name: LocalName; at: [number, number] }[] = [
  { name: { en: 'New Market', bn: 'নিউ মার্কেট' }, at: [90.3847, 23.733] },
  { name: { en: 'Dhanmondi', bn: 'ধানমন্ডি' }, at: [90.3742, 23.7461] },
  { name: { en: 'Lalmatia', bn: 'লালমাটিয়া' }, at: [90.368, 23.755] },
  { name: { en: 'Mohammadpur', bn: 'মোহাম্মদপুর' }, at: [90.3589, 23.7662] },
  { name: { en: 'Shyamoli', bn: 'শ্যামলী' }, at: [90.365, 23.774] },
  { name: { en: 'Agargaon', bn: 'আগারগাঁও' }, at: [90.378, 23.778] },
  { name: { en: 'Mirpur 1', bn: 'মিরপুর ১' }, at: [90.3537, 23.7957] },
  { name: { en: 'Mirpur 10', bn: 'মিরপুর ১০' }, at: [90.3687, 23.8069] },
  { name: { en: 'Farmgate', bn: 'ফার্মগেট' }, at: [90.3897, 23.7577] },
  { name: { en: 'Karwan Bazar', bn: 'কারওয়ান বাজার' }, at: [90.3935, 23.7509] },
  { name: { en: 'Tejgaon', bn: 'তেজগাঁও' }, at: [90.399, 23.764] },
  { name: { en: 'Mohakhali', bn: 'মহাখালী' }, at: [90.405, 23.778] },
  { name: { en: 'Banani', bn: 'বনানী' }, at: [90.4066, 23.7937] },
  { name: { en: 'Gulshan 1', bn: 'গুলশান ১' }, at: [90.4163, 23.7806] },
  { name: { en: 'Gulshan 2', bn: 'গুলশান ২' }, at: [90.4148, 23.7925] },
  { name: { en: 'Baridhara', bn: 'বারিধারা' }, at: [90.423, 23.799] },
  { name: { en: 'Notun Bazar', bn: 'নতুন বাজার' }, at: [90.425, 23.798] },
  { name: { en: 'Badda', bn: 'বাড্ডা' }, at: [90.4267, 23.7806] },
  { name: { en: 'Merul Badda', bn: 'মেরুল বাড্ডা' }, at: [90.428, 23.7716] },
  { name: { en: 'Rampura', bn: 'রামপুরা' }, at: [90.4208, 23.7652] },
  { name: { en: 'Banasree', bn: 'বনশ্রী' }, at: [90.4335, 23.7603] },
  { name: { en: 'Aftabnagar', bn: 'আফতাবনগর' }, at: [90.4462, 23.7672] },
  { name: { en: 'Hatirjheel', bn: 'হাতিরঝিল' }, at: [90.406, 23.756] },
  { name: { en: 'Moghbazar', bn: 'মগবাজার' }, at: [90.404, 23.749] },
  { name: { en: 'Malibagh', bn: 'মালিবাগ' }, at: [90.413, 23.749] },
  { name: { en: 'Shantinagar', bn: 'শান্তিনগর' }, at: [90.414, 23.74] },
  { name: { en: 'Khilgaon', bn: 'খিলগাঁও' }, at: [90.426, 23.751] },
  { name: { en: 'Basabo', bn: 'বাসাবো' }, at: [90.429, 23.742] },
  { name: { en: 'Mugda', bn: 'মুগদা' }, at: [90.43, 23.732] },
  { name: { en: 'Motijheel', bn: 'মতিঝিল' }, at: [90.417, 23.733] },
  { name: { en: 'Paltan', bn: 'পল্টন' }, at: [90.412, 23.736] },
  { name: { en: 'Shahbagh', bn: 'শাহবাগ' }, at: [90.396, 23.738] },
  { name: { en: 'Dhaka University', bn: 'ঢাকা বিশ্ববিদ্যালয়' }, at: [90.3925, 23.734] },
  { name: { en: 'Azimpur', bn: 'আজিমপুর' }, at: [90.386, 23.728] },
  { name: { en: 'Lalbagh', bn: 'লালবাগ' }, at: [90.388, 23.719] },
  { name: { en: 'Wari', bn: 'ওয়ারী' }, at: [90.419, 23.718] },
  { name: { en: 'Sadarghat', bn: 'সদরঘাট' }, at: [90.407, 23.708] },
  { name: { en: 'Jatrabari', bn: 'যাত্রাবাড়ী' }, at: [90.434, 23.71] },
  { name: { en: 'Kuril', bn: 'কুড়িল' }, at: [90.42, 23.82] },
  { name: { en: 'Bashundhara', bn: 'বসুন্ধরা' }, at: [90.433, 23.819] },
  { name: { en: 'Khilkhet', bn: 'খিলক্ষেত' }, at: [90.423, 23.829] },
  { name: { en: 'Uttara', bn: 'উত্তরা' }, at: [90.398, 23.874] },
];

/** The pilot areas, where bharaghor has places today. */
export const pilotPlaces = dhakaPlaces.filter(({ name }) =>
  ['Rampura', 'Banasree', 'Aftabnagar'].includes(name.en),
);

/** Distance between two [longitude, latitude] points, in kilometres. */
export function kmBetween([lng1, lat1]: [number, number], [lng2, lat2]: [number, number]): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLng = (lng2 - lng1) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export function nearest(at: [number, number], places: typeof dhakaPlaces) {
  return places
    .map((place) => ({ place, km: kmBetween(at, place.at) }))
    .reduce((best, next) => (next.km < best.km ? next : best));
}

/** Further than this from the nearest named place, we don't guess a neighbourhood. */
const namedWithinKm = 3;
/** Closer than this to a pilot area counts as being in it. */
const insideKm = 1.2;

/** The caption for a visitor at `at`: "Near New Market" and "5.1 km from Rampura, …". */
export function describeWhere(at: [number, number], locale: Locale, t: HeroWhereText) {
  const pilot = nearest(at, pilotPlaces);
  const named = nearest(at, dhakaPlaces);
  const label =
    pilot.km > 30
      ? t.outside
      : named.km <= namedWithinKm
        ? fill(t.near, { area: named.place.name[locale] })
        : t.place;
  const line =
    pilot.km <= insideKm
      ? t.inside
      : fill(t.away, { km: formatKm(pilot.km, locale), area: pilot.place.name[locale] });
  return { label, line };
}
