import { beforeAll, describe, expect, it } from 'vitest';
import type { AssistantReply, ListingCard } from '@findspace/contracts';
import { say } from './say';
import { loadText, type AssistantText } from './text';

const now = new Date('2026-12-25T12:00:00Z');
const nothing: AssistantReply = {
  topic: null,
  text: null,
  search: null,
  places: [],
  pages: [],
  go: null,
  offerAlert: false,
  guide: null,
};
const found = (params: string, total: number, unused: string[] = []): AssistantReply => ({
  ...nothing,
  search: { params, total, unused },
});
const place = {
  rent: 5500,
  serviceCharge: 500,
  utilitiesEstimate: 600,
  advanceMonths: 2,
  confirmedAt: '2026-12-25T06:00:00Z',
} as ListingCard;

let en: AssistantText;
let bn: AssistantText;
beforeAll(async () => {
  [en, bn] = await Promise.all([loadText.en(), loadText.bn()]);
});

describe('an answer in words', () => {
  it('says how many homes match, and for what', () => {
    const search = 'type=room&area=rampura&max=15000';
    expect(say(found(search, 3), 'en', en, now)).toBe(
      '3 homes match: Rooms in Rampura, up to ৳15,000 a month.',
    );
    expect(say(found(search, 0), 'en', en, now)).toContain('Nothing vacant matches this right now');
    expect(say(found(search, 3), 'bn', bn, now)).toContain('৩টা');
  });

  it('names a word or two it left out, but not a whole sentence', () => {
    expect(say(found('type=room', 3, ['pool']), 'en', en, now)).toContain('pool');
    expect(say(found('type=room', 3, ['my', 'cousin', 'says']), 'en', en, now)).not.toContain(
      'cousin',
    );
  });

  it('answers about the home itself from its own numbers', () => {
    const about = (topic: AssistantReply['topic'], home = place) =>
      say({ ...nothing, topic, places: [home] }, 'en', en, now);
    expect(about('advance')).toContain('৳17,600');
    expect(about('total')).toContain('৳6,600');
    expect(about('fresh')).toContain('6 hours ago');
    expect(about('advance', { ...place, advanceMonths: null })).toBe(en.a.here.advanceUnknown);
    expect(about('total', { ...place, serviceCharge: null })).toBe(
      en.a.here.totalPartial.replace('{amount}', '৳6,100'),
    );
  });

  it('keeps the model’s own words, and admits what it did not understand', () => {
    expect(say({ ...nothing, text: 'Two rooms fit.' }, 'en', en, now)).toBe('Two rooms fit.');
    expect(say(nothing, 'bn', bn, now)).toBe(bn.a.topics.unclear);
  });
});
