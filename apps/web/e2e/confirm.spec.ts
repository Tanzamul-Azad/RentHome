import { expect, test } from '@playwright/test';
import { expectNoAxeViolations } from './axe';

const place = {
  category: 'seat',
  block: 'east-rampura',
  rent: 5500,
  photoUrl: null,
  confirmedAt: '2026-12-20T04:00:00.000Z',
};

test('a link that is not ours is refused in plain words', async ({ page }) => {
  await page.goto('/bn/confirm#nonsense');
  await expect(page.getByRole('heading', { name: 'এই লিংক আর কাজ করে না' })).toBeVisible();
  await expectNoAxeViolations(page);
});

// Real links are signed on the server and work once (modules/availability/tests), so the two
// answers are given here.
test('one tap answers, and the key in the link never leaves in an address', async ({ page }) => {
  const addresses: string[] = [];
  page.on('request', (request) => addresses.push(request.url()));
  await page.route('**/api/v1/vacancy/look', (route) => route.fulfill({ json: place }));
  await page.route('**/api/v1/vacancy/answer', (route) => {
    expect(route.request().postDataJSON()).toMatchObject({ token: 'secret-key' });
    return route.fulfill({ status: 204 });
  });
  await page.goto('/en/confirm#secret-key');
  await expect(page.getByRole('heading', { name: 'Is it still vacant?' })).toBeVisible();
  await expectNoAxeViolations(page);
  await page.getByRole('button', { name: 'Still vacant' }).click();
  await expect(page.getByRole('heading', { name: /Thank you/ })).toBeVisible();
  expect(addresses.filter((address) => address.split('#')[0]?.includes('secret-key'))).toEqual([]);
});
