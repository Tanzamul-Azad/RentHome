import { expect, test } from 'vitest';
import { placeCode } from './report-form';

test.each([
  ['s-101', 's-101'],
  ['  P-3FA9 ', 'p-3fa9'],
  ['https://findspace.example/bn/listing/s-101?from=saved', 's-101'],
  ['/en/listing/p-3fa9#cost', 'p-3fa9'],
  ['', null],
  ['the blue building', null],
  ['https://example.com/s-101x/other', null],
])('placeCode(%j) is %j', (typed, code) => {
  expect(placeCode(typed)).toBe(code);
});
