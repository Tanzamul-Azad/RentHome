import type { BlockId, Category } from '@renthome/contracts';
import type { Locale } from '@renthome/i18n/locales';

/** One person's words about a place they found here, published only with their written permission. */
export interface Voice {
  id: string;
  /** First name and an initial, as the person agreed to show it. */
  name: Record<Locale, string>;
  role: Record<Locale, string>;
  quote: Record<Locale, string>;
  category: Category;
  block: BlockId;
  /** The month they moved in, "YYYY-MM". */
  movedIn: string;
  /** A photo of the place they moved into, taken with the owner's permission. */
  photo: string;
}

/**
 * Real quotes, each with the person's written permission on file. Empty until the founder
 * supplies them; while it is empty the landing has no quotes section in production.
 */
export const publishedVoices: readonly Voice[] = [];

/** Invented quotes for reviewing the design in development. Never rendered in production. */
const sampleVoices: readonly Voice[] = [
  {
    id: 'sample-1',
    name: { en: 'Nusrat J.', bn: 'নুসরাত জে.' },
    role: { en: 'Student, East West University', bn: 'শিক্ষার্থী, ইস্ট ওয়েস্ট ইউনিভার্সিটি' },
    quote: {
      en: 'The card said ৳6,600 a month with gas and Wi-Fi. That is exactly what I paid. No surprise bill in the first month.',
      bn: 'কার্ডে লেখা ছিল গ্যাস আর ওয়াই-ফাই সহ মাসে ৳৬,৬০০। আমি ঠিক সেটাই দিয়েছি। প্রথম মাসে বাড়তি কোনো বিল আসেনি।',
    },
    category: 'seat',
    block: 'banasree-c',
    movedIn: '2026-11',
    photo: '/sample/photo-1787784543094-38d1ad52db3a.avif',
  },
  {
    id: 'sample-2',
    name: { en: 'Rafi H.', bn: 'রাফি এইচ.' },
    role: { en: 'Junior engineer', bn: 'জুনিয়র ইঞ্জিনিয়ার' },
    quote: {
      en: 'I visited before paying anything. The room was still free, the same as the photos, and the owner had confirmed it that morning.',
      bn: 'কিছু দেওয়ার আগে গিয়ে দেখেছি। রুমটা তখনও খালি ছিল, ছবির মতোই, আর মালিক সেদিন সকালেই খালি থাকার কথা জানিয়েছিলেন।',
    },
    category: 'room',
    block: 'east-rampura',
    movedIn: '2026-10',
    photo: '/sample/photo-1697899131342-2f311347f1c5.webp',
  },
  {
    id: 'sample-3',
    name: { en: 'Tasnim A.', bn: 'তাসনিম এ.' },
    role: { en: 'Student, BRAC University', bn: 'শিক্ষার্থী, ব্র্যাক ইউনিভার্সিটি' },
    quote: {
      en: 'Gate time, meals and guest rules were on the page. I knew what living there meant before I called.',
      bn: 'গেট বন্ধের সময়, খাবার আর অতিথির নিয়ম পেজেই ছিল। ফোন করার আগেই জানতাম ওখানে থাকা কেমন হবে।',
    },
    category: 'mess',
    block: 'aftabnagar',
    movedIn: '2026-09',
    photo: '/sample/photo-1722607760671-0b3555fe53eb.webp',
  },
  {
    id: 'sample-4',
    name: { en: 'Shuvo K.', bn: 'শুভ কে.' },
    role: { en: 'Bank officer', bn: 'ব্যাংক কর্মকর্তা' },
    quote: {
      en: 'Three places on my list elsewhere were already taken. Here every one I opened had been confirmed within two days.',
      bn: 'অন্য জায়গায় আমার তালিকার তিনটা বাসা আগেই ভাড়া হয়ে গিয়েছিল। এখানে যেটাই খুলেছি, দুই দিনের মধ্যে খালি থাকার খবর ছিল।',
    },
    category: 'seat',
    block: 'west-rampura',
    movedIn: '2026-11',
    photo: '/sample/photo-1784886330082-a628b99fae8a.webp',
  },
];

/** Real quotes when there are any; otherwise samples in development and nothing in production. */
export function landingVoices(production = process.env.NODE_ENV === 'production'): {
  voices: readonly Voice[];
  sample: boolean;
} {
  if (publishedVoices.length) return { voices: publishedVoices, sample: false };
  return production ? { voices: [], sample: false } : { voices: sampleVoices, sample: true };
}
