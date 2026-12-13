import { expect, test } from '@playwright/test';
import { expectNoAxeViolations } from './axe';

test('demo terms and privacy open in place and respect motion preferences', async ({ page }) => {
  await page.goto('/en/signin');
  const dialog = page.getByRole('dialog');
  for (const [name, mode] of [
    ['Demo terms', 'no-preference'],
    ['Privacy notes', 'reduce'],
  ] as const) {
    await page.emulateMedia({ reducedMotion: mode });
    const button = page.getByRole('button', { name, exact: true });
    await button.click();
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveCSS('animation-name', mode === 'reduce' ? 'none' : 'panel-in');
    await expectNoAxeViolations(page);
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
    await expect(page).toHaveURL('/en/signin');
  }
});

test('gallery follows the viewer, sharing keeps the public path only', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/listing/s-101?from=saved&pick=s-101,s-104');
  await page.getByRole('button', { name: 'View full screen' }).click();
  const modal = page.getByRole('dialog');
  if (test.info().project.name === 'phone') {
    const photo = modal.locator('.motion-photo');
    await photo.dispatchEvent('touchstart', {
      touches: [{ identifier: 0, clientX: 260, clientY: 320 }],
    });
    await photo.dispatchEvent('touchend', {
      changedTouches: [{ identifier: 0, clientX: 80, clientY: 324 }],
    });
  } else await page.keyboard.press('ArrowRight');
  await expect(modal).toContainText('Photo 2 of');
  await expectNoAxeViolations(page);
  await page.keyboard.press('Escape');
  await expect(page.locator('main p[aria-live=polite]').first()).toContainText('Photo 2 of');
  await page.getByRole('button', { name: 'Share listing' }).click();
  await expect(modal.getByRole('textbox')).toHaveValue(
    new URL('/en/listing/s-101', page.url()).href,
  );
  await modal.getByRole('button', { name: 'Copy link' }).click();
  await expect(modal.getByRole('status')).toHaveText(/copied|Select the link/);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Share listing' })).toBeFocused();
});

test('report follows the listing, retains text offline and gives a demo receipt', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/listing/s-101');
  await page.locator('main a[href*="help?listing="]').click();
  const form = page.locator('#report');
  await expect(form.getByRole('combobox')).toHaveValue('s-101');
  await form.getByRole('button', { name: 'Try reporting' }).click();
  await expect(form.getByRole('alert')).toBeVisible();
  await form.getByLabel('Already rented').check();
  await form.getByRole('textbox').fill('Sample note');
  await page.context().setOffline(true);
  await form.getByRole('button', { name: 'Try reporting' }).click();
  await expect(form.getByRole('alert')).toContainText('offline');
  await page.context().setOffline(false);
  await expect(form.getByRole('textbox')).toHaveValue('Sample note');
  await expectNoAxeViolations(page);
  await form.getByRole('button', { name: 'Try reporting' }).click();
  await expect(form.getByRole('status')).toContainText('DEMO-');
  await form.getByRole('link', { name: 'Back to listing' }).click();
  await expect(page).toHaveURL('/en/listing/s-101');
});

test('draft resumes and review edits preserve choices, photo previews stay local', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/list/place');
  const main = page.getByRole('main');
  for (const name of ['category', 'block', 'gender'])
    await main
      .locator('input[name=' + name + ']')
      .first()
      .locator('..')
      .click();
  await main.getByText('Students', { exact: true }).click();
  await main.getByLabel('Floor', { exact: true }).fill('5');
  await main.getByLabel('Floors in the building').fill('3');
  const submit = main.locator('form button[type=submit]');
  await submit.click();
  await expect(main.getByLabel('Floors in the building')).toBeFocused();
  await main.getByLabel('Floors in the building').fill('6');
  await submit.click();
  await page.locator('[name=rent]').fill('6000');
  await page.locator('[name=advanceMonths]').fill('2');
  await expect(main.getByRole('complementary')).toContainText('from ৳18,000');
  await main.getByRole('link', { name: 'Finish later' }).click();
  await expect(page).toHaveURL('/en/list');
  await page.reload();
  await main.getByRole('link', { name: 'Continue your draft' }).click();
  await expect(page).toHaveURL('/en/list/cost');
  await expect(page.locator('[name=rent]')).toHaveValue('6000');
  await submit.click();
  await main.getByLabel('I represent the owner').check();
  await page.locator('[name=available]').fill('2027-01-15');
  await expect(main).toContainText('No SMS is sent');
  await main.getByRole('link', { name: 'Edit', exact: true }).first().click();
  await expect(main.getByLabel('Students')).toBeChecked();
  await submit.click();
  await expect(page).toHaveURL('/en/list/review');
  await expect(main.getByLabel('I represent the owner')).toBeChecked();
  await expect(page.locator('[name=available]')).toHaveValue('2027-01-15');
  const picker = main.locator('input[type=file]');
  await picker.setInputFiles({
    name: 'bad.png',
    mimeType: 'image/png',
    buffer: Buffer.from('invalid'),
  });
  await expect(main.getByRole('alert')).toBeVisible();
  const pixel = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
    'base64',
  );
  await picker.setInputFiles(
    ['one', 'two'].map((name) => ({ name: name + '.png', mimeType: 'image/png', buffer: pixel })),
  );
  await expect(main.getByText('2 of 15 photos')).toBeVisible();
  await main.getByRole('button', { name: 'Set as cover' }).click();
  await main.getByRole('button', { name: 'Remove photo 1' }).click();
  await expect(main.getByText('1 of 15 photos')).toBeVisible();
  await expectNoAxeViolations(page);
  await page.reload();
  await expect(main.getByText('0 of 15 photos')).toBeVisible();
});

// The mock API's service worker would fetch the map host itself, past page.route, so it stays off here.
test.describe('without the mock API worker', () => {
  test.use({ serviceWorkers: 'block' });

  test('audience and date survive sorting, map failure still offers the list', async ({
    page,
    isMobile,
  }) => {
    await page.route('https://tiles.openfreemap.org/**', (route) => route.abort());
    await page.goto('/en/search?type=seat');
    if (!isMobile) {
      await page.locator('summary').filter({ hasText: 'Who can stay' }).click();
      await page.getByRole('link', { name: 'Men only', exact: true }).click();
      await expect(page).toHaveURL(/men=1/);
    }
    await page.getByRole('button', { name: /^Filters/ }).click();
    const sheet = page.getByRole('dialog');
    if (isMobile) await sheet.getByText('Men only', { exact: true }).click();
    await sheet.getByLabel('Move in by').fill('2099-12-31');
    await sheet.getByRole('button', { name: /^Show / }).click();
    await expect(page).toHaveURL(/by=2099-12-31/);
    expect(new URL(page.url()).searchParams.get('men')).toBe('1');
    await page.locator('summary:visible').filter({ hasText: 'Freshest first' }).click();
    await page.getByRole('link', { name: 'Lowest total' }).click();
    await expect(page).toHaveURL(/sort=price/);
    expect(new URL(page.url()).searchParams.get('by')).toBe('2099-12-31');
    if (isMobile) await page.getByRole('button', { name: 'Map', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Retry map' })).toBeVisible({ timeout: 15000 });
    const map = isMobile ? page.getByRole('dialog') : page.locator('aside');
    await map.locator('a[href*="#result-"]').first().click();
    await expect(page.locator('article h2 a:focus')).toBeVisible();
  });

  test('a map whose style loads but whose tiles never arrive is not left blank', async ({
    page,
    isMobile,
  }) => {
    // Tile requests stay pending, as on a stalled connection: no error event ever fires.
    await page.route(/tiles\.openfreemap\.org\/planet\/.+/, () => new Promise<void>(() => {}));
    await page.goto('/en/search?type=seat');
    if (isMobile) await page.getByRole('button', { name: 'Map', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Retry map' })).toBeVisible({ timeout: 15000 });
  });
});
