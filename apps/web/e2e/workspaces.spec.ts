import { test, expect } from '@playwright/test';
import { signedIn, signedInAsLister } from './accounts';
import { expectNoAxeViolations } from './axe';

test('owners are asked to sign in before they see their places', async ({ page }) => {
  await page.goto('/en/host');
  await expect(page.getByRole('heading', { name: 'Sign in to see your places' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sign in' }).last()).toHaveAttribute(
    'href',
    '/en/signin?next=%2Fen%2Fhost',
  );
  await expectNoAxeViolations(page);
});

test('a new lister sees their drafts and what each one still needs', async ({ page }) => {
  await signedIn(page, { places: [{ category: 'seat', rent: 4500 }] });
  await page.goto('/en/host');
  const card = page.locator('article').filter({ hasText: 'Unfinished place' });
  await expect(card).toBeVisible();
  await expect(card.getByRole('link', { name: 'Finish listing' })).toHaveAttribute(
    'href',
    '/en/list/place',
  );
  await expect(page.getByText('Sample')).toHaveCount(0);
  await expectNoAxeViolations(page);
});

test('a lister confirms a place is still vacant on the server', async ({ page }) => {
  await signedInAsLister(page);
  await page.goto('/en/host');
  const card = page
    .locator('article')
    .filter({ has: page.getByRole('button', { name: 'Still vacant' }) });
  await card.first().getByRole('button', { name: 'Still vacant' }).click();
  await expect(page.locator('main').getByRole('status')).toContainText('Availability updated');
  await page.reload();
  await expect(page.getByText(/days left to confirm/).first()).toBeVisible();
});

test('local reviewer can inspect evidence and record decisions with reasons', async ({
  page,
  isMobile,
}) => {
  const response = await page.goto('/en/admin');
  if (process.env.CI) {
    expect(response?.status()).toBe(404);
    return;
  }
  await expect(page.getByRole('heading', { name: 'Review queue' })).toBeVisible();
  const search = page.getByLabel('Search by place or area');
  await search.fill('xxyy');
  await expect(page.getByText('No results for this search.')).toBeVisible();
  await page.getByLabel('Clear search').click();
  await page.getByRole('button', { name: /Room in/ }).click();
  await expect(page.getByText('Approve', { exact: true })).toBeDisabled();
  await expectNoAxeViolations(page);
  if (isMobile) {
    await page.getByRole('button', { name: 'Back to list' }).click();
    await page.getByRole('button', { name: /Room in/ }).click();
  }
  await page.getByRole('button', { name: 'Request changes' }).click();
  await expect(page.locator('main').getByRole('alert')).toContainText('Enter a reason first');
  await page.locator('#reason').fill('Check permission');
  await page.getByRole('button', { name: 'Request changes' }).click();
  await page.getByRole('button', { name: /Seat in/ }).click();
  await page.getByRole('button', { name: /Photo 2 of/ }).click();
  await expect(page.locator('figcaption')).toContainText('2 /');
  await page.getByRole('button', { name: 'View full screen' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('dialog')).toContainText('Photo 3 of');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByText('Approve', { exact: true }).click();
  await page.getByRole('button', { name: /Reports/ }).click();
  await page.getByRole('button', { name: /Already rented/ }).click();
  await page.locator('#reason').fill('Availability changed');
  await page.getByRole('button', { name: 'Suspend listing' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Decisions 3' }).click();
  await page.getByRole('button', { name: /Room in/ }).click();
  await expect(page.getByText('Check permission')).toBeVisible();
});

test('questions can be searched, cleared via topic and expanded', async ({ page }) => {
  await page.goto('/en/help');
  const input = page.getByLabel('Search questions and answers');
  await input.fill('xxxxx');
  await expect(page.getByText(/No results/)).toBeVisible();
  await page.getByRole('navigation', { name: 'Browse by topic' }).getByText('Money').click();
  await expect(input).toHaveValue('');
  await page.locator('#money summary').first().press('Enter');
  await expect(page.locator('#money details[open] p')).toBeVisible();
});
