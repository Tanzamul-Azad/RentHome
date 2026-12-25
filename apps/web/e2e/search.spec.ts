import { expect, test, type Page } from '@playwright/test';
import { signedIn } from './accounts';
import { expectNoAxeViolations } from './axe';

/*
 * Search results against the API's sample listings: paging, unknown costs, saving places and
 * alerts, signed in and out. A signed-in person is a new synthetic account made through the API.
 */

const results = (page: Page) => page.locator('[data-result-index]');
const firstHeart = (page: Page) => page.getByRole('button', { name: /^Save / }).first();

test('results open 20 at a time; Show more adds the next page and moves focus to it', async ({
  page,
}) => {
  await page.goto('/en/search?max=7000');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('places vacant now');
  await expect(results(page)).toHaveCount(20);
  await expect(page.getByText(/^Showing 20 of \d+$/)).toBeVisible();
  await expectNoAxeViolations(page);

  await page.getByRole('link', { name: /^Show \d+ more$/ }).click();
  await expect(page).toHaveURL(/shown=40/);
  await expect(results(page).nth(20)).toBeVisible();
  await expect(page.locator('[data-result-index="20"] h2 a')).toBeFocused();
  await expect(page.getByText('That’s every place that matches.')).toBeVisible();
});

test('a budget search leaves out unknown costs until asked, and says why each place matches', async ({
  page,
}) => {
  await page.goto('/en/search?max=7000');
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toContainText('places vacant now');
  const before = Number((await heading.innerText()).match(/\d+/)?.[0]);
  await expect(results(page).first()).toContainText(/under your budget|Within your budget/);

  await page.getByRole('link', { name: 'Show them' }).click();
  await expect(page).toHaveURL(/unknown=1/);
  await expect(page.getByText(/Including places with an unknown monthly cost/)).toBeVisible();
  await expect(heading).not.toContainText(String(before));
  const after = Number((await heading.innerText()).match(/\d+/)?.[0]);
  expect(after).toBeGreaterThan(before);
  await expect(page.getByRole('link', { name: 'Hide them' })).toBeVisible();
});

test('signed out, the heart asks to sign in, and the place is saved on return', async ({
  page,
}) => {
  await page.goto('/en/search');
  await firstHeart(page).click();
  const dialog = page.getByRole('dialog', { name: 'Sign in to save places' });
  await expect(dialog).toBeVisible();
  await expectNoAxeViolations(page);

  const href = await dialog
    .getByRole('link', { name: 'Sign in or create an account' })
    .getAttribute('href');
  const next = new URL(href ?? '', 'http://localhost').searchParams.get('next') ?? '';
  expect(next).toMatch(/^\/en\/search\?save=[sp]-\w+$/);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(firstHeart(page)).toBeFocused();

  // Back from signing in (signed in through the API; the screens are tested in auth.spec.ts).
  await signedIn(page);
  await page.goto(next);
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/en\/search$/);
  await expect(firstHeart(page)).toHaveAttribute('aria-pressed', 'true');
});

test('signed in, a saved place can be removed and put back with Undo', async ({ page }) => {
  await signedIn(page);
  await page.goto('/en/search');
  const heart = firstHeart(page);
  await heart.click();
  await expect(heart).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();

  await heart.click();
  await expect(heart).toHaveAttribute('aria-pressed', 'false');
  const saved = page.waitForResponse((response) => response.request().method() === 'PUT');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(heart).toHaveAttribute('aria-pressed', 'true');
  await saved;

  await page.reload();
  await expect(firstHeart(page)).toHaveAttribute('aria-pressed', 'true');
});

test('an alert is turned on for the search, with at least one way to reach the person', async ({
  page,
}) => {
  await signedIn(page);
  await page.goto('/en/search?type=seat');
  await page.getByRole('button', { name: 'Tell me when one like this is vacant' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Hear when a home like this is vacant' });
  await expect(dialog).toContainText('Seats across Dhaka');
  await expectNoAxeViolations(page);

  const sms = dialog.getByRole('checkbox', { name: /SMS to/ });
  await dialog.getByText(/SMS to/).click();
  await expect(sms).not.toBeChecked();
  await dialog.getByRole('button', { name: 'Turn on alert' }).click();
  await expect(dialog).toContainText('Choose at least one way to reach you.');

  await dialog.getByText(/SMS to/).click();
  await expect(sms).toBeChecked();
  await dialog.getByText('As soon as one is vacant').click();
  await dialog.getByRole('button', { name: 'Turn on alert' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(/^Alert on\. /)).toBeVisible();
  const results = page.locator('header').filter({ hasText: 'vacant now' });
  await expect(results.getByRole('button', { name: 'Change' })).toBeFocused();
  await expect(results).toContainText('As soon as one is vacant, by SMS');
});

test('on a phone, the filter sheet loads on demand, counts matches and applies them', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'phone', 'The filter sheet is the phone layout.');
  await page.goto('/en/search?max=7000');
  const open = page.getByRole('button', { name: /^Filters/ });
  await open.click();
  const sheet = page.getByRole('dialog', { name: 'Filters' });
  const submit = sheet.getByRole('button', { name: /^Show \d+ place/ });
  const before = await submit.innerText();
  await sheet.getByText('Lift', { exact: true }).click();
  await expect(submit).not.toHaveText(before);
  await expectNoAxeViolations(page);

  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
  await open.click();
  await expect(submit).toHaveText(before);
  await sheet.getByText('Lift', { exact: true }).click();
  await submit.click();
  await expect(page).toHaveURL(/has=lift/);
});

test('the Bangla results page has no accessibility problems', async ({ page }) => {
  await page.goto('/bn/search?max=7000');
  await expect(results(page).first()).toBeVisible();
  await expectNoAxeViolations(page);
});

test('on desktop, filters set in the sheet show as chips that remove one at a time', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Phones list filters inside the sheet');
  await page.goto('/en/search?by=2099-12-31&has=lift,wifi&area=rampura');
  const applied = page.getByRole('list', { name: 'Filters on' });
  await expect(applied.getByRole('link', { name: /^Remove / })).toHaveCount(3);
  await applied.getByRole('link', { name: 'Remove Lift' }).click();
  await expect(page).not.toHaveURL(/lift/);
  expect(new URL(page.url()).searchParams.get('has')).toBe('wifi');
  await page.getByRole('link', { name: 'Clear all' }).first().click();
  await expect(page).not.toHaveURL(/area=|by=|has=/);
  await expect(applied).toHaveCount(0);
  await expectNoAxeViolations(page);
});

test('a search in the person’s own words becomes filters and says what it left out', async ({
  page,
}) => {
  await page.goto('/en/search');
  const box = page.getByRole('searchbox', { name: 'Say what you need in your own words' });
  await box.fill('quiet women seat near EWU under 8000');
  await box.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: 'Searched without' })).toContainText(
    '“quiet”',
  );
  await page.getByRole('link', { name: 'Remove Within 30 min of EWU' }).click();
  await expect(page).toHaveURL(/\/en\/search\?type=seat&max=8000&women=1$/);
  await expect(box).toHaveValue('');
  await expectNoAxeViolations(page);
});
