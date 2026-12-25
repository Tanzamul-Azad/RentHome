import { test, expect } from '@playwright/test';
import { signedIn, signedInAsLister, signedInAsReviewer, waitingPlace } from './accounts';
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

test('the review desk is closed to everyone but reviewers', async ({ page }) => {
  await page.goto('/en/admin');
  await expect(
    page.getByRole('heading', { name: 'Sign in to open the review desk' }),
  ).toBeVisible();
  await signedIn(page);
  await page.reload();
  await expect(page.getByRole('link', { name: 'Go to My places' })).toHaveAttribute(
    'href',
    '/en/host',
  );
  await expect(page.getByRole('button', { name: 'Approve' })).toHaveCount(0);
});

test('a reviewer records a check and sends a place back with a reason', async ({
  page,
  baseURL,
}) => {
  const owner = await waitingPlace(baseURL ?? '');
  const more = await Promise.all(Array.from({ length: 5 }, () => waitingPlace(baseURL ?? '')));
  expect(more).toHaveLength(5);
  await signedInAsReviewer(page);
  await page.goto('/en/admin');
  const search = page.getByLabel('Search by place, owner or area');
  await search.fill('xxyyzz');
  await expect(page.getByText('No results for this search.')).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).click();
  await search.fill(owner);
  await page.getByRole('button', { name: new RegExp(owner) }).click();

  // Renters choose by photos, so a place without one cannot go live.
  await expect(page.getByRole('button', { name: 'Approve' })).toBeDisabled();
  await page.getByRole('button', { name: 'Record for today: Owner permission' }).click();
  await expect(page.getByText('Check saved.')).toBeVisible();
  await expectNoAxeViolations(page);

  await page.getByRole('button', { name: 'Send back' }).click();
  await page.getByText('Photos', { exact: true }).click();
  await page.getByLabel('Note for the owner').fill(`Add a photo of the room, ${owner}.`);
  await page.getByRole('button', { name: 'Send back to the owner' }).click();
  await expect(page.getByText('went back to its owner')).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Decisions' }).click();
  await expect(page.getByText(`Add a photo of the room, ${owner}.`)).toBeVisible();
  await page.getByRole('button', { name: 'Pilot' }).click();
  await expect(page.getByRole('heading', { name: 'Renters and owners in touch' })).toBeVisible();
  await expectNoAxeViolations(page);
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

test('a signed-in lister sends a finished draft and finds it in review', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/list/place');
  const main = page.getByRole('main');
  await main.getByLabel('Area', { exact: true }).selectOption('rampura');
  for (const name of ['category', 'block', 'bathroom', 'gender'])
    await main
      .locator('input[name=' + name + ']')
      .first()
      .locator('..')
      .click();
  await page.locator('[name=floor]').fill('3');
  await page.locator('[name=floors]').fill('6');
  const next = main.locator('form button[type=submit]');
  await next.click();
  await page.locator('[name=rent]').fill('5200');
  await next.click();
  await expect(page).toHaveURL('/en/list/review');
  await page.locator('[name=available]').fill('2027-02-01');
  await main.getByLabel('I own this place').check();
  // Signed out, sending asks for an account and keeps the draft here.
  await next.click();
  await expect(main.getByRole('alert')).toContainText('Sign in to send it');

  await signedIn(page);
  await page.reload();
  await page.locator('form button[type=submit]').click();
  await expect(page.getByRole('heading', { name: 'Sent for review' })).toBeVisible();
  await page.getByRole('link', { name: 'Go to My places' }).click();
  const card = page.locator('article').filter({ hasText: '৳5,200' });
  await expect(card).toContainText('In review');
});
