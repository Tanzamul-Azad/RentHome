import { expect, test } from '@playwright/test';
import { existingAccount, testAccounts } from './accounts';
import { expectNoAxeViolations } from './axe';

test('client navigation across languages does not render a React script element', async ({
  page,
}) => {
  const warnings: string[] = [];
  page.on('console', (message) => {
    if (/Encountered a script tag|hydration|didn't match/i.test(message.text())) {
      warnings.push(message.text());
    }
  });
  page.on('pageerror', (error) => warnings.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/about');
  const documentStart = await page.evaluate(() => performance.timeOrigin);
  const bangla = page.getByRole('banner').locator('a[hreflang="bn"]');
  // Before React has taken the link over, a click is an ordinary page load.
  await expect
    .poll(() => bangla.evaluate((el) => Object.keys(el).some((key) => key.startsWith('__react'))))
    .toBe(true);
  await bangla.click();
  await expect(page).toHaveURL('/bn/about');
  await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(documentStart);
  expect(warnings).toEqual([]);
});

test('sign-in keeps the search and its pending action across a language change', async ({
  page,
}) => {
  await page.goto('/en/search?type=seat&max=7000');
  const header = page.getByRole('banner');
  const signIn = header.getByRole('link', { name: 'Sign in' });
  await expect(signIn).toHaveAttribute(
    'href',
    '/en/signin?next=%2Fen%2Fsearch%3Ftype%3Dseat%26max%3D7000',
  );
  await page
    .getByRole('button', { name: /^Save / })
    .first()
    .click();
  await page.getByRole('dialog').getByRole('link').click();
  await expect(page).toHaveURL(/\/en\/signin\?/);
  const returnTo = new URL(page.url()).searchParams.get('next')!;
  expect(returnTo).toContain('save=');
  await header.locator('a[hreflang="bn"]').click();
  await expect(page).toHaveURL(/\/bn\/signin\?/);
  expect(new URL(page.url()).searchParams.get('next')).toBe(returnTo.replace('/en/', '/bn/'));
});

test('a listing links back to the same filtered results and open page count', async ({ page }) => {
  const results = '/en/search?max=7000&shown=40';
  await page.goto(results);
  const card = page.locator('[data-result-index="24"] h2 a');
  await card.click();
  const back = page.getByRole('link', { name: 'Back to results' });
  await expect(back).toHaveAttribute('href', results);
  await back.click();
  await expect(page).toHaveURL(results);
  await expect(card).toBeVisible();
});

test('a direct sample listing offers nearby search, photo controls and a reachable cost panel', async ({
  page,
  isMobile,
}) => {
  await page.goto('/en/listing/s-101');
  await expect(page.getByText(/Available now ·/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Find places in this area' })).toHaveAttribute(
    'href',
    '/en/search?area=rampura',
  );
  await page.getByRole('button', { name: 'Next photo' }).click();
  await expect(
    page.locator('[aria-live="polite"]').filter({ hasText: /The building · Photo 2 of/ }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Previous photo' }).click();
  await expect(
    page.locator('[aria-live="polite"]').filter({ hasText: /The room · Photo 1 of/ }),
  ).toBeVisible();
  if (isMobile) {
    await page.getByRole('link', { name: 'View costs' }).click();
    await expect(page.getByRole('heading', { name: 'What you pay' })).toBeInViewport();
  }
  const jump = page.getByRole('navigation', { name: 'On this page' });
  for (const [name, target] of [
    ['Costs', '#listing-cost'],
    ['Checks', '#listing-checks'],
    ['Area', '#listing-area'],
  ] as const) {
    await jump.getByRole('link', { name }).click();
    await expect(page.locator(target)).toBeInViewport();
    await expect(page.locator(target)).toBeFocused();
  }
  await expect(page.getByText('Preview listing. Replies start at launch.')).toBeVisible();
  await expectNoAxeViolations(page);
});

test('saving the main listing survives sign-in and keeps its shortlist return link', async ({
  page,
  baseURL,
}) => {
  const phone = await existingAccount(baseURL ?? '', 'Rafi');
  const listing = '/en/listing/s-101?from=saved';
  await page.goto(listing);
  const mainHeart = page
    .getByRole('button', { name: 'Save Seat in East Rampura', exact: true })
    .first();
  await mainHeart.click();
  await page
    .getByRole('dialog')
    .getByRole('link', { name: 'Sign in or create an account' })
    .click();
  await page.getByLabel('Mobile number').fill(phone);
  await page.getByRole('main').getByRole('button', { name: 'Continue', exact: true }).click();
  // The heart fills at once; reload only after the server has stored the save.
  const stored = page.waitForResponse(
    (response) => response.url().includes('/me/saved/') && response.request().method() === 'PUT',
  );
  await page.getByRole('textbox', { name: '6-digit code' }).pressSequentially(testAccounts.code);
  await expect(page).toHaveURL(listing);
  await expect(mainHeart).toHaveAttribute('aria-pressed', 'true');
  expect((await stored).ok()).toBe(true);
  await expect(page.getByRole('main').getByRole('link', { name: 'Saved places' })).toHaveAttribute(
    'href',
    '/en/me/saved',
  );
  await page.reload();
  await expect(mainHeart).toHaveAttribute('aria-pressed', 'true');
});

test('a listing with unknown utilities describes its price as a lower bound when shared', async ({
  page,
}) => {
  await page.goto('/en/listing/s-104');
  await expect(page).toHaveTitle(/from ৳6,500 a month/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    /from ৳6,500 a month/,
  );
});

test('an unavailable listing photo keeps its gallery frame and an accessible next action', async ({
  page,
}) => {
  // Cover the smaller rendition too.
  await page.context().route('**/_next/image?**', (route) => route.abort());
  await page.goto('/bn/listing/s-101');
  const gallery = page.locator('ul.snap-x');
  const first = gallery.getByRole('listitem').first();
  await expect(first.getByText('ছবিটা খুলছে না')).toBeVisible();
  await page.getByRole('button', { name: 'পরের ছবি' }).click();
  await expect(gallery.getByRole('listitem').nth(1)).toBeInViewport({ ratio: 0.9 });
});
