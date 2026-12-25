import { expect, test } from '@playwright/test';
import { signedIn } from './accounts';
import { expectNoAxeViolations } from './axe';

test('the terms open as their own page from sign-in', async ({ page }) => {
  await page.goto('/en/signin');
  const terms = page.getByRole('link', { name: 'terms of use', exact: true });
  await expect(terms).toHaveAttribute('href', '/en/terms');
  await expect(terms).toHaveAttribute('target', '_blank');
  await page.goto('/en/terms');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Terms of use');
  await page
    .getByRole('navigation', { name: 'On this page' })
    .getByRole('link', { name: /Which law applies/ })
    .click();
  await expect(page).toHaveURL('/en/terms#law');
  await expectNoAxeViolations(page);
});

test('sign-up has its own address and links back to sign-in', async ({ page }) => {
  await page.goto('/en/signup');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Make a free account');
  await expect(page.getByRole('link', { name: 'Sign in', exact: true }).last()).toHaveAttribute(
    'href',
    '/en/signin',
  );
  await expectNoAxeViolations(page);
  await page.goto('/en/signin');
  await expect(
    page.getByRole('main').getByRole('link', { name: 'Make a free account' }),
  ).toHaveAttribute('href', '/en/signup');
});

test('gallery follows the viewer, sharing keeps the public path only', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/listing/s-101?from=saved&pick=s-101,s-104');
  await page.getByRole('button', { name: /^1\/\d+ · All \d+ photos$/ }).click();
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
  await page.getByRole('button', { name: 'Share this place' }).click();
  await expect(modal.getByRole('textbox')).toHaveValue(
    new URL('/en/listing/s-101', page.url()).href,
  );
  await modal.getByRole('button', { name: 'Copy link' }).click();
  await expect(modal.getByRole('status')).toHaveText(/copied|Select the link/);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Share this place' })).toBeFocused();
});

test('report follows the listing, keeps its text offline and gives a reference', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/listing/s-101');
  await page.locator('main a[href*="help?listing="]').click();
  const form = page.locator('#report');
  const place = form.getByLabel('Which place?');
  const details = form.getByRole('textbox', { name: /^Details/ });
  await expect(place).toHaveValue('s-101');
  await form.getByRole('button', { name: 'Send report' }).click();
  await expect(form).toContainText('Choose what happened');
  await form.getByText('Already rented', { exact: true }).click();
  await details.fill('Sample note');
  await place.fill('s-999999');
  await form.getByRole('button', { name: 'Send report' }).click();
  await expect(form).toContainText("We don't have a place with this code");
  await expect(place).toBeFocused();
  await place.fill('https://example.test/bn/listing/s-101?from=saved');
  await page.context().setOffline(true);
  await form.getByRole('button', { name: 'Send report' }).click();
  await expect(form.getByRole('alert')).toContainText('offline');
  await page.context().setOffline(false);
  await expect(details).toHaveValue('Sample note');
  await expectNoAxeViolations(page);
  await form.getByRole('button', { name: 'Send report' }).click();
  await expect(form.getByRole('status')).toContainText(/R-[0-9A-Z]{8}/);
  await form.getByRole('link', { name: 'Back to the place' }).click();
  await expect(page).toHaveURL('/en/listing/s-101');
});

test('draft resumes and review edits preserve choices, photo previews stay local', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/list/place');
  const main = page.getByRole('main');
  await page.locator('select[name=area]').selectOption('rampura');
  for (const name of ['category', 'block', 'bathroom', 'gender'])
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
  await expect(main.getByText('from ৳18,000')).toBeVisible();
  await main.getByRole('link', { name: 'Finish later' }).click();
  await expect(page).toHaveURL('/en/list');
  await page.reload();
  await main.getByRole('link', { name: 'Continue your draft' }).click();
  await expect(page).toHaveURL('/en/list/cost');
  await expect(page.locator('[name=rent]')).toHaveValue('6000');
  await submit.click();
  await main.getByLabel('I represent the owner').check();
  await page.locator('[name=available]').fill('2027-01-15');
  await main.getByRole('link', { name: 'Edit: The place' }).click();
  await expect(main.getByLabel('Students')).toBeChecked();
  await submit.click();
  await expect(page).toHaveURL('/en/list/review');
  await expect(main.getByLabel('I represent the owner')).toBeChecked();
  await expect(page.locator('[name=available]')).toHaveValue('2027-01-15');
  const picker = main.getByLabel('Add photos: The room');
  await picker.setInputFiles({
    name: 'bad.png',
    mimeType: 'image/png',
    buffer: Buffer.from('invalid'),
  });
  await expect(main.getByRole('alert')).toBeVisible();
  // Any two pictures of ours that are large enough.
  await picker.setInputFiles(['room', 'owner'].map((name) => `src/images/scenes/${name}.webp`));
  await expect(main.getByText('2 of 15 photos')).toBeVisible();
  await main.getByRole('button', { name: 'Set photo 2 as cover' }).click();
  await main.getByRole('button', { name: 'Remove photo 1' }).click();
  await expect(main.getByText('1 of 15 photos')).toBeVisible();
  await expectNoAxeViolations(page);
  await page.reload();
  await expect(main.getByText('1 of 15 photos')).toBeVisible();
  // Park the local draft, then edit a different place. Its upload queue must be empty.
  await signedIn(page, { places: [{ category: 'room', rent: 6100 }] });
  await page.goto('/en/host');
  await main.getByRole('link', { name: 'Finish listing' }).click();
  await expect(page).toHaveURL('/en/list/place');
  await page.goto('/en/list/review');
  await expect(main.getByText(/6,100/).first()).toBeVisible();
  await expect(main.getByText('0 of 15 photos')).toBeVisible();
  await expect(main.getByRole('button', { name: 'Remove photo 1' })).toHaveCount(0);
});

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
