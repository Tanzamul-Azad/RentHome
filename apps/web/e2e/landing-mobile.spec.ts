import { expect, test } from '@playwright/test';

test('the first-screen language switch keeps the current choices in both directions', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'The first-screen language control is part of the compact layout.');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en');
  const landing = page.locator('.landing:visible');
  const form = landing.locator('form.search:visible');
  // The form that reads the address has taken the place of the prerendered one.
  await expect(page.locator('form.search')).toHaveCount(1);
  await form
    .locator('label')
    .filter({ has: page.locator('[value="room"]') })
    .click();
  await form.locator('[name="area"]').selectOption('banasree');
  await form.locator('[name="max"]').selectOption('');
  await form.locator('[name="audience"]').selectOption('');
  await page.getByRole('banner').getByRole('button', { name: 'বাংলা', exact: true }).click();
  await expect(page).toHaveURL(/\/bn\?/);
  await expect(form.locator('[value="room"]')).toBeChecked();
  await expect(form.locator('[name="area"]')).toHaveValue('banasree');
  await expect(form.locator('[name="max"]')).toHaveValue('');
  await expect(form.locator('[name="audience"]')).toHaveValue('');
  await form.locator('[name="area"]').selectOption('aftabnagar');
  await form.locator('[name="max"]').selectOption('10000');
  await form.locator('[name="audience"]').selectOption('male');
  await page.getByRole('banner').getByRole('button', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/en\?/);
  await expect(form.locator('[name="area"]')).toHaveValue('aftabnagar');
  await form.getByRole('button', { name: 'Search' }).click();
  await expect(page).toHaveURL(
    (url) =>
      url.pathname === '/en/search' &&
      url.searchParams.get('type') === 'room' &&
      url.searchParams.get('area') === 'aftabnagar' &&
      url.searchParams.get('max') === '10000' &&
      url.searchParams.get('audience') === 'male',
  );
});

test('landing navigation uses the shared tabs at compact widths and leaves search reachable', async ({
  page,
  isMobile,
}) => {
  await page.goto('/bn');
  const tabs = page.locator('nav[data-bottom-bar="tabs"]');
  if (!isMobile) {
    await expect(tabs).toBeHidden();
    return;
  }
  await expect(tabs).toBeVisible();
  await expect(tabs.getByRole('link')).toHaveCount(4);
  await expect(tabs.getByRole('button', { name: 'জিজ্ঞেস' })).toBeVisible();
  await expect(tabs.locator('[aria-current="page"]')).toHaveAttribute('href', '/bn');
  await expect(page.getByRole('banner').getByRole('button', { name: 'English' })).toBeInViewport();
  const submit = page.locator('form.search:visible button.go');
  await expect(submit).toBeInViewport({ ratio: 1 });
  const button = await submit.boundingBox();
  const bar = await tabs.boundingBox();
  expect(button!.y + button!.height).toBeLessThanOrEqual(bar!.y);
  await tabs.locator('a[href="/bn/me/saved"]').click();
  await expect(page).toHaveURL(/\/bn\/me\/saved/);
});
