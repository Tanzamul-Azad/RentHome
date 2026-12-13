import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from './axe';

test('owner can confirm, undo, mark rented and restore a sample on this device', async ({
  page,
}) => {
  await page.goto('/en/host');
  const prompt = page.locator('main section').filter({ hasText: 'Is this place still vacant?' });
  await expect(prompt).toContainText('Is this place still vacant?');
  await expectNoAxeViolations(page);
  await prompt.getByRole('button', { name: 'Still vacant' }).click();
  await expect(prompt).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await prompt.getByRole('button', { name: 'Mark rented' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Rented 2' }).click();
  const flat = page.locator('article').filter({ hasText: 'Flat in Banasree' });
  await flat.getByRole('button', { name: 'Make available' }).click();
  await expect(flat).toHaveCount(0);
  await page.getByRole('button', { name: 'Vacant 3' }).click();
  await expect(flat).toBeVisible();
  await page.getByRole('button', { name: /Enquiries/ }).click();
  await page.getByRole('button', { name: 'Mark handled' }).first().click();
  await expect(page.getByRole('button', { name: 'Mark handled' })).toHaveCount(1);
  await page.getByRole('button', { name: 'Checks' }).click();
  await expect(page.getByText('Owner permission')).toHaveCount(5);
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

test('owner actions stay usable when the browser declines storage', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Storage unavailable', 'QuotaExceededError');
    };
  });
  await page.goto('/en/host');
  const prompt = page.locator('main section').filter({ hasText: 'Is this place still vacant?' });
  await prompt.getByRole('button', { name: 'Still vacant' }).click();
  await expect(page.locator('main').getByRole('alert')).toContainText('Storage unavailable');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(prompt).toBeVisible();
});
