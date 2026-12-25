import { describe, expect, test } from 'vitest';
import type { AccountDetails, PreferencesInput, SessionUser } from '@renthome/contracts';
import { destination, maskPhone, safeNext } from './flow';

const user: SessionUser = {
  id: 'u-1',
  firstName: 'Rafi',
  phoneMasked: null,
  email: 'someone@example.com',
  intent: 'find',
  profileComplete: true,
  reviewer: false,
};

const details = (
  preferences: PreferencesInput,
  gender: AccountDetails['gender'] = 'unsaid',
): AccountDetails => ({
  firstName: 'Rafi',
  lastName: '',
  intent: 'find',
  gender,
  occupation: null,
  institution: '',
  language: 'en',
  phoneMasked: null,
  email: 'someone@example.com',
  google: false,
  since: '2026-12-01T04:00:00+00:00',
  version: 1,
  preferences,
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

  test('opens a first search built from single answers', () => {
    const url = destination(
      'en',
      null,
      user,
      details(
        { categories: ['seat'], areas: ['rampura'], maxBudget: 7000, moveIn: 'now' },
        'woman',
      ),
    );
    const params = new URL(url, 'https://x.test').searchParams;
    expect(url.startsWith('/en/search?')).toBe(true);
    expect(params.get('type')).toBe('seat');
    expect(params.get('area')).toBe('rampura');
    expect(params.get('max')).toBe('7000');
    expect(params.get('women')).toBe('open');
  });

  test('leaves a filter open when several answers were chosen', () => {
    const url = destination(
      'en',
      null,
      user,
      details({ categories: ['seat', 'room'], areas: [], maxBudget: null, moveIn: null }),
    );
    expect(url).toBe('/en/search');
  });
});

test('maskPhone shows only the first and last three digits', () => {
  expect(maskPhone('01712345678')).toBe('017 ••••• 678');
});
