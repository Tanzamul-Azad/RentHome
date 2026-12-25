import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  fill,
  formatAgo,
  formatClock,
  formatDay,
  formatDhakaTime,
  formatMonth,
  formatDuration,
  formatNumber,
  formatTaka,
  localDigits,
  toLatinDigits,
} from './format.ts';

test('lakh grouping in both locales', () => {
  assert.equal(formatNumber(120000, 'en'), '1,20,000');
  assert.equal(formatNumber(120000, 'bn'), '১,২০,০০০');
});

test('taka sign with Bangla digits', () => {
  assert.equal(formatTaka(6500, 'bn'), '৳৬,৫০০');
  assert.equal(formatTaka(6500, 'en'), '৳6,500');
});

test('relative time picks minutes, hours, then days', () => {
  const now = new Date('2026-12-11T12:00:00Z');
  const ago = (ms: number) => new Date(now.getTime() - ms);
  assert.equal(formatAgo(ago(20 * 60_000), now, 'en'), '20 minutes ago');
  assert.equal(formatAgo(ago(6 * 3_600_000), now, 'en'), '6 hours ago');
  assert.equal(formatAgo(ago(3 * 86_400_000), now, 'en'), '3 days ago');
});

test('clock times and calendar days', () => {
  assert.equal(formatClock('22:30', 'en'), '10:30 pm');
  assert.equal(formatClock('22:30', 'bn'), 'রাত ১০:৩০');
  assert.equal(formatClock('08:00', 'bn'), 'সকাল ৮:০০');
  assert.equal(formatDay('2026-12-15', 'en'), '15 Dec');
});

test('fill keeps unknown placeholders', () => {
  assert.equal(fill('{n} places in {area}', { n: 3 }), '3 places in {area}');
});

test('countdowns pad seconds and never go below zero', () => {
  assert.equal(formatDuration(65, 'en'), '1:05');
  assert.equal(formatDuration(59.2, 'bn'), '১:০০');
  assert.equal(formatDuration(-3, 'en'), '0:00');
});

test('Bangla digits read as Latin', () => {
  assert.equal(toLatinDigits('০১৭১২৩৪৫৬৭৮'), '01712345678');
});

test('localDigits shows digits in the page language and leaves other text alone', () => {
  assert.equal(localDigits('017 ••••• 678', 'bn'), '০১৭ ••••• ৬৭৮');
  assert.equal(localDigits('017 ••••• 678', 'en'), '017 ••••• 678');
});

test('the Dhaka time names the part of the day in Bangla', () => {
  const evening = new Date('2026-12-12T17:49:00Z');
  assert.equal(formatDhakaTime(evening, 'en'), '11:49 pm');
  assert.equal(formatDhakaTime(evening, 'bn'), 'রাত ১১:৪৯');
});

test('a month reads with its year in both locales', () => {
  assert.equal(formatMonth('2026-11', 'en'), 'Nov 2026');
  assert.match(formatMonth('2026-11', 'bn'), /২০২৬/);
});
