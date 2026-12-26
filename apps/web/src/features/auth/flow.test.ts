import { describe, expect, test } from 'vitest';
import type { AccountDetails, SessionUser } from '@findspace/contracts';
import { destination, maskPhone, safeNext } from './flow';

const user: SessionUser = {
  id: 'u-1',
  firstName: 'Rafi',
  phoneMasked: null,
  email: 'someone@example.com',
  intent: 'find',
  profileComplete: true,
  search: '',
  staff: [],
};

const details = (search: string): AccountDetails => ({
  firstName: 'Rafi',
  lastName: '',
  intent: 'find',
  gender: 'woman',
  occupation: null,
  institution: '',
  language: 'en',
  phoneMasked: null,
  email: 'someone@example.com',
  google: false,
  since: '2026-12-01T04:00:00+00:00',
  version: 1,
  preferences: { categories: [], areas: [], maxBudget: null, moveIn: null },
  search,
});

describe('safeNext', () => {
  test('keeps pages on this site in the same language', () => {
    expect(safeNext('/en/listing/abc', 'en')).toBe('/en/listing/abc');
  });

  test.each([
    ['another site', 'https://example.com/en/help'],
    ['a protocol-relative address', '//example.com/en/help'],
    ['the other language', '/bn/help'],
    ['the sign-in page itself', '/en/signin?step=code'],
    ['nothing', null],
  ])('drops %s', (_, value) => {
    expect(safeNext(value, 'en')).toBeNull();
  });
});

describe('destination', () => {
  test('returns to the page the person came from first', () => {
    expect(destination('en', '/en/help', user, null)).toBe('/en/help');
  });

  test('sends listers to the listing flow', () => {
    expect(destination('bn', null, { ...user, intent: 'list' }, null)).toBe('/bn/list');
  });

  test('opens search when no preferences were given', () => {
    expect(destination('en', null, user, null)).toBe('/en/search');
  });

  const answers = 'type=seat&area=dhanmondi,mohammadpur&max=7000&women=open';

  test('opens the search their answers describe, at sign-up and at every later sign-in', () => {
    expect(destination('en', null, user, details(answers))).toBe(`/en/search?${answers}`);
    expect(destination('en', null, { ...user, search: answers }, null)).toBe(
      `/en/search?${answers}`,
    );
  });

  test('answers given just now win over the results page they signed up from', () => {
    const from = '/en/search?type=seat&area=';
    expect(destination('en', from, user, details(answers))).toBe(`/en/search?${answers}`);
    expect(destination('en', from, user, details('women=open'))).toBe(from);
  });

  test('a place or alert they were about to save still comes first', () => {
    for (const next of ['/en/listing/s-1', '/en/search?save=s-1', '/en/search?type=seat&alert=1'])
      expect(destination('en', next, user, details(answers))).toBe(next);
  });
});

test('maskPhone shows only the first and last three digits', () => {
  expect(maskPhone('01712345678')).toBe('017 ••••• 678');
});
