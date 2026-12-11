import { describe, expect, test } from 'vitest';
import type { SessionUser } from '@renthome/contracts';
import { destination, maskPhone, safeNext } from './flow';

const user: SessionUser = {
  id: 'u-1',
  firstName: 'Rafi',
  phoneMasked: null,
  email: 'someone@example.com',
  intent: 'find',
  profileComplete: true,
};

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
    const url = destination('en', null, user, {
      categories: ['seat'],
      areas: ['rampura'],
      maxBudget: 7000,
      moveIn: 'now',
      smsAlerts: false,
      emailAlerts: true,
    });
    const params = new URL(url, 'https://x.test').searchParams;
    expect(url.startsWith('/en/search?')).toBe(true);
    expect(params.get('type')).toBe('seat');
    expect(params.get('area')).toBe('rampura');
    expect(params.get('max')).toBe('7000');
  });

  test('leaves a filter open when several answers were chosen', () => {
    const url = destination('en', null, user, {
      categories: ['seat', 'room'],
      areas: [],
      maxBudget: null,
      moveIn: null,
      smsAlerts: false,
      emailAlerts: false,
    });
    expect(new URL(url, 'https://x.test').searchParams.has('type')).toBe(false);
  });
});

test('maskPhone shows only the first and last three digits', () => {
  expect(maskPhone('01712345678')).toBe('017 ••••• 678');
});
