import { expect, test, type Page } from '@playwright/test';
import { sampleListingIds } from '@renthome/contracts/fixtures';
import { expectNoAxeViolations } from './axe';

async function withSaved(page: Page, ids: string[]) {
  await page.addInitScript((ids) => {
    if (sessionStorage.getItem('seeded')) return;
    localStorage.setItem(
      'mock.session',
      JSON.stringify({
        id: 'u-saved-test',
        firstName: 'Test',
        email: null,
        phoneMasked: '018 ••••• 678',
        intent: 'find',
        profileComplete: true,
      }),
    );
    localStorage.setItem('mock.saved.u-saved-test', JSON.stringify(ids));
    sessionStorage.setItem('seeded', 'yes');
  }, ids);
}

test.beforeEach(async ({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

test('a signed-out shortlist offers a return path without exposing the pair', async ({ page }) => {
  const path = '/en/me/saved/compare?pick=s-101%2Cs-104';
  await page.goto(path);
  const main = page.getByRole('main');
  await expect(main.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
    'href',
    '/en/signin?next=' + encodeURIComponent(path),
  );
  await expect(main.getByRole('table')).toHaveCount(0);
  await expectNoAxeViolations(page);
});

test('compare two saved places, keep lower bounds, sorting and selections across locales', async ({
  page,
}) => {
  await withSaved(page, ['s-101', 's-104', 's-102']);
  await page.goto('/en/me/saved');
  const main = page.getByRole('main');
  await main.getByRole('combobox').selectOption('price');
  await expect(main.locator('h2').first()).toContainText('Banasree');
  await main.getByRole('button', { name: /^Compare · Seat in East/ }).click();
  await main.getByRole('button', { name: /^Compare · Seat in Banasree/ }).click();
  await expect(main.getByRole('button', { name: /^Compare · Room/ })).toBeDisabled();
  await expectNoAxeViolations(page);
  await main.getByRole('link', { name: 'Compare places' }).click();
  const table = main.getByRole('table');
  await expect(table.locator('tbody').nth(0).locator('td')).toHaveText(['৳6,600', 'from ৳6,500']);
  await expect(table.locator('tbody').nth(1).locator('td')).toHaveText(['৳17,600', 'from ৳18,500']);
  await expectNoAxeViolations(page);
  const comparison = page.url();
  await table.getByRole('link', { name: /Banasree/ }).click();
  await expect(page.locator('#listing-cost')).toContainText('from ৳18,500');
  await main.getByRole('link', { name: 'Compare places' }).click();
  await expect(page).toHaveURL(comparison);
  await page.getByRole('banner').locator('a[hreflang="bn"]').click();
  await expect(table).toContainText('৳১৮,৫০০ থেকে');
  await main.getByRole('link', { name: 'বাছাই বদলান' }).click();
  await expect(main.getByRole('combobox')).toHaveValue('price');
  await expect(main.getByRole('button', { pressed: true, name: /^বাছাই করেছেন/ })).toHaveCount(2);
});

test('opening more saved places focuses the next card and survives refresh', async ({ page }) => {
  await withSaved(page, sampleListingIds.slice(0, 22));
  await page.goto('/en/me/saved');
  const main = page.getByRole('main');
  await expect(main.locator('h2')).toHaveCount(20);
  await main.getByRole('link', { name: 'Show 2 more' }).click();
  await expect(main.locator('h2 a').nth(20)).toBeFocused();
  await page.reload();
  await expect(main.locator('h2')).toHaveCount(22);
});

test('a stale comparison cannot show an unsaved place, removal offers undo', async ({ page }) => {
  await withSaved(page, ['s-101']);
  await page.goto('/en/me/saved/compare?pick=s-101,s-104');
  const main = page.getByRole('main');
  await expect(main.getByText(/Choose two places that/)).toBeVisible();
  await expect(main.getByRole('table')).toHaveCount(0);
  await main.getByRole('link', { name: 'Change places' }).click();
  await main.getByRole('button', { name: 'Save Seat in East Rampura' }).click();
  await expect(main.getByText(/Tap the heart/)).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  await page.reload();
  await expect(
    main.getByRole('button', { name: 'Save Seat in East Rampura', pressed: true }),
  ).toBeVisible();
});

test('listers can check what to photograph without leaving their draft', async ({ page }) => {
  await page.goto('/en/list#photo-guide');
  await expect(page.locator('#photo-guide')).toContainText('house numbers');
  await page.goto('/en/list/place');
  await page.locator('summary').filter({ hasText: 'Photos that help' }).click();
  await expect(page.getByText('The bed and study space')).toBeVisible();
});
