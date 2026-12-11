import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { mockAccounts } from '../src/mocks/accounts';

/*
 * Sign-in and sign-up against the mock API (development server, src/mocks). Every screen is also
 * checked with axe for WCAG 2.1 A/AA problems.
 */

async function expectNoAxeViolations(page: Page) {
  // Measure the settled screen, not a dialog halfway through fading in.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

const main = (page: Page) => page.getByRole('main');

test('a new renter signs up with a phone number and lands on their first search', async ({ page }) => {
  await page.goto('/en/signin');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Sign in or create an account');
  await expectNoAxeViolations(page);

  // Nothing typed: the field says what is wrong and takes focus.
  await main(page).getByRole('button', { name: 'Continue', exact: true }).click();
  const phone = page.getByLabel('Mobile number');
  await expect(phone).toBeFocused();
  await expect(phone).toHaveAttribute('aria-invalid', 'true');

  // A synthetic number that is not the returning test account.
  await phone.fill('01812345678');
  await main(page).getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL(/step=code/);
  await expect(page.getByText('Code sent')).toBeVisible();

  const code = page.getByRole('textbox', { name: '6-digit code' });
  await expect(code).toBeFocused();
  await code.pressSequentially('111111');
  await expect(main(page).getByRole('alert')).toContainText('4 tries left');

  await page.getByRole('button', { name: "Didn't get the code?" }).click();
  const help = page.getByRole('dialog', { name: "Didn't get the code?" });
  await expect(help).toBeVisible();
  await expectNoAxeViolations(page);
  await page.keyboard.press('Escape');
  await expect(help).toBeHidden();

  await code.pressSequentially(mockAccounts.code);
  await expect(page).toHaveURL(/step=about/);
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();

  // Submitting empty lists every problem at the top.
  await main(page).getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(main(page).getByRole('alert').first()).toContainText('5 things need fixing');
  await expectNoAxeViolations(page);

  await page.getByLabel('First name').fill('Rafi');
  await page.getByRole('radio', { name: 'Find a place' }).check({ force: true });
  await page.getByText('Prefer not to say', { exact: true }).click();
  await page.getByText('Student', { exact: true }).click();
  await expect(page.getByLabel('University or college')).toBeVisible();
  await page.getByText("I'm 18 or older").click();
  await page.getByText(/I agree to the/).click();
  await main(page).getByRole('button', { name: 'Continue', exact: true }).click();

  await expect(page).toHaveURL(/step=looking/);
  await expect(page.getByRole('button', { name: /Rafi/ })).toBeVisible();
  await expectNoAxeViolations(page);
  await page.getByText('Seat', { exact: true }).click();
  await page.getByText('Rampura', { exact: true }).click();
  await main(page).getByRole('button', { name: 'Show my places' }).click();

  await expect(page).toHaveURL(/\/en\/search\?.*type=seat/);
  await expect(page.getByText('Welcome to bharaghor, Rafi')).toBeVisible();
});

test('a returning account signs in with email and password and goes back to the page it came from', async ({ page }) => {
  await page.goto('/en/signin?next=%2Fen%2Fhelp');
  await main(page).getByRole('button', { name: 'Continue with email' }).click();
  await expect(page).toHaveURL(/step=email/);
  await page.getByLabel('Email address').fill(mockAccounts.email);
  await page.getByRole('button', { name: 'Use my password instead' }).click();

  await page.getByLabel('Password', { exact: true }).fill('not-the-password');
  await main(page).getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(main(page).getByRole('alert')).toBeVisible();

  await page.getByLabel('Password', { exact: true }).fill(mockAccounts.password);
  await main(page).getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/en\/help$/);
  await expect(page.getByText(`Welcome back, ${mockAccounts.firstName}`)).toBeVisible();

  // Signing out from the header menu.
  await page.getByRole('button', { name: `Your account: ${mockAccounts.firstName}` }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page.getByText("You're signed out")).toBeVisible();
  await expect(page.getByRole('banner').getByRole('link', { name: 'Sign in' })).toHaveAttribute(
    'href',
    '/en/signin?next=%2Fen%2Fhelp',
  );
});

test('a reload keeps the sign-up step and where to return', async ({ page }) => {
  await page.goto('/en/signin?next=%2Fen%2Fhelp');
  await page.getByLabel('Mobile number').fill('01812345678');
  await main(page).getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('textbox', { name: '6-digit code' }).pressSequentially(mockAccounts.code);
  await expect(page).toHaveURL(/step=about&next=%2Fen%2Fhelp/);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Tell us about you');
  await expect(page).toHaveURL(/step=about&next=%2Fen%2Fhelp/);
});

test('too many requests counts down and blocks the button', async ({ page }) => {
  await page.goto('/en/signin');
  await page.getByLabel('Mobile number').fill(mockAccounts.rateLimitedPhone);
  await main(page).getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(main(page).getByRole('alert')).toContainText('Too many requests');
  // A failed send keeps the number in the box.
  await expect(page.getByLabel('Mobile number')).toHaveValue('017 0000 0000');
  await expect(main(page).getByRole('button', { name: 'Continue', exact: true })).toBeDisabled();

  // The limit is per number, so another number may be tried straight away.
  await page.getByLabel('Mobile number').fill('01812345678');
  await expect(main(page).getByRole('alert')).toBeHidden();
  await expect(main(page).getByRole('button', { name: 'Continue', exact: true })).toBeEnabled();
});

test('the phone tab bar steps aside so the form has the bottom of the screen', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'The tab bar exists only below 1024 px.');
  await page.goto('/en/help');
  await expect(page.getByRole('navigation', { name: 'Sections' })).toBeVisible();
  await page.goto('/en/signin');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Sections' })).toBeHidden();
});

test('the Bangla page has no accessibility problems', async ({ page }) => {
  await page.goto('/bn/signin');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expectNoAxeViolations(page);
});

test('a number typed and sent before the page is ready is kept and sent once it is', async ({ page }) => {
  // A slow phone: the scripts arrive well after the form is on screen.
  await page.route('**/_next/static/chunks/**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    await route.continue();
  });
  await page.goto('/en/signin', { waitUntil: 'domcontentloaded' });
  await page.locator('input[type=tel]').fill('01812345678');
  await page.locator('main form button[type=submit]').click();
  await expect(page).toHaveURL(/step=code/, { timeout: 30_000 });
});

test('Back and Forward move between steps', async ({ page }) => {
  await page.goto('/en/signin');
  await main(page).getByRole('button', { name: 'Continue with email' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Continue with email');
  await page.goBack();
  await expect(page).toHaveURL(/\/en\/signin$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Sign in or create an account');
  await page.goForward();
  await expect(page).toHaveURL(/step=email/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Continue with email');
});
