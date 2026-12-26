import { expect, test, type Page } from '@playwright/test';
import { newPhone, testAccounts } from './accounts';
import { expectNoAxeViolations } from './axe';

/*
 * Sign-in and sign-up against the local API, where every code is the test code. New accounts use
 * a number no other test uses. Every screen is also checked with axe for WCAG 2.1 A/AA problems.
 */

const main = (page: Page) => page.getByRole('main');

test('a new renter signs up with a phone number and lands on their first search', async ({
  page,
}) => {
  await page.goto('/en/signin');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Sign in to Find Space');
  await expectNoAxeViolations(page);

  // Nothing typed: the field says what is wrong and takes focus.
  await main(page).getByRole('button', { name: 'Continue', exact: true }).click();
  const phone = page.getByRole('textbox', { name: 'Mobile number' });
  await expect(phone).toBeFocused();
  await expect(phone).toHaveAttribute('aria-invalid', 'true');

  // A synthetic number no other test uses.
  await phone.fill(newPhone());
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

  await code.pressSequentially(testAccounts.code);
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
  await main(page)
    .getByRole('button', { name: /^Show (my|\d+) places?$/ })
    .click();

  await expect(page).toHaveURL(/\/en\/search\?.*type=seat/);
  await expect(page.getByText('Welcome to Find Space, Rafi')).toBeVisible();
});

test('what a new renter asks for is what every visit shows', async ({ page }) => {
  await page.goto('/en/signin');
  const number = newPhone();
  const enter = async () => {
    await page.getByRole('textbox', { name: 'Mobile number' }).fill(number);
    await main(page).getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByRole('textbox', { name: '6-digit code' }).pressSequentially(testAccounts.code);
  };
  await enter();
  await page.getByLabel('First name').fill('Rafi');
  await page.getByRole('radio', { name: 'Find a place' }).check({ force: true });
  await page.getByText('Prefer not to say', { exact: true }).click();
  await page.getByText('Student', { exact: true }).click();
  await page.getByText("I'm 18 or older").click();
  await page.getByText(/I agree to the/).click();
  await main(page).getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByText('Seat', { exact: true }).click();
  const all = page.getByRole('button', { name: /^All \d+ areas$/ });
  if (await all.isVisible()) await all.click();
  await page.getByText('Dhanmondi', { exact: true }).click();

  // The button counts what they will see, and the results are exactly those.
  const finish = main(page).getByRole('button', { name: /^Show \d+ places?$/ });
  const count = Number((await finish.innerText()).match(/\d+/)?.[0]);
  await finish.click();
  const asked = /\/en\/search\?(?=.*type=seat)(?=.*area=dhanmondi)/;
  await expect(page).toHaveURL(asked);
  await expect(main(page).getByText('These are the answers you gave us.')).toBeVisible();
  const cards = main(page).getByRole('article');
  await expect(cards).toHaveCount(count);
  for (const card of await cards.all()) await expect(card).toContainText('Dhanmondi');

  // Coming back later, by the menu or by signing in again, opens the same places.
  await page.goto('/en/help');
  await expect(page.getByRole('button', { name: /Rafi/ })).toBeVisible();
  await page.getByRole('link', { name: 'Find a place' }).first().click();
  await expect(page).toHaveURL(asked);
  await page.context().clearCookies();
  await page.goto('/en/signin');
  await enter();
  await expect(page).toHaveURL(asked);
});

test('a returning account signs in with email and password and goes back to the page it came from', async ({
  page,
}) => {
  await page.goto('/en/signin?next=%2Fen%2Fhelp');
  await main(page).getByRole('link', { name: 'Continue with email' }).click();
  await expect(page).toHaveURL(/step=email/);
  await page.getByLabel('Email address').fill(testAccounts.email);
  await page.getByRole('button', { name: 'Use my password instead' }).click();

  await page.getByLabel('Password', { exact: true }).fill('not-the-password');
  await main(page).getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(main(page).getByRole('alert')).toBeVisible();

  await page.getByLabel('Password', { exact: true }).fill(testAccounts.password);
  await main(page).getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/en\/help$/);
  await expect(page.getByText(`Welcome back, ${testAccounts.firstName}`)).toBeVisible();

  // Signing out from the header menu.
  await page.getByRole('button', { name: `Your account: ${testAccounts.firstName}` }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page.getByText("You're signed out")).toBeVisible();
  await expect(page.getByRole('banner').getByRole('link', { name: 'Sign in' })).toHaveAttribute(
    'href',
    '/en/signin?next=%2Fen%2Fhelp',
  );
});

test('Google is asked with the page to come back to, and its answer is explained', async ({
  page,
}) => {
  // Google itself is not visited: the API's tests cover the exchange behind its callback.
  await page.route('**/api/v1/auth/social/google', async (route) => {
    expect(route.request().postDataJSON()).toEqual({ next: '/en/saved' });
    await route.fulfill({
      json: { url: new URL('/en/signin?google=cancelled&next=%2Fen%2Fsaved', page.url()).href },
    });
  });
  await page.goto('/en/signin?next=%2Fen%2Fsaved');
  await main(page).getByRole('button', { name: 'Continue with Google' }).click();
  await expect(main(page).getByRole('alert')).toContainText('came back before signing in');

  await page.goto('/en/signin?google=email');
  await expect(main(page).getByRole('alert')).toContainText("can't confirm that this email");
  await expect(main(page).getByRole('link', { name: 'Continue with email' })).toBeVisible();
});

test('a reload keeps the sign-up step and where to return', async ({ page }) => {
  await page.goto('/en/signin?next=%2Fen%2Fhelp');
  await page.getByRole('textbox', { name: 'Mobile number' }).fill(newPhone());
  await main(page).getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('textbox', { name: '6-digit code' }).pressSequentially(testAccounts.code);
  await expect(page).toHaveURL(/step=about&next=%2Fen%2Fhelp/);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('A bit about you');
  await expect(page).toHaveURL(/step=about&next=%2Fen%2Fhelp/);
});

test('too many requests counts down and blocks the button', async ({ page }) => {
  // The API's limit takes several sends in a row; here its answer for one number is replayed.
  const limited = '01700000000';
  await page.route('**/api/v1/auth/otp/request', (route) =>
    route.request().postDataJSON()?.to === limited
      ? route.fulfill({
          status: 429,
          contentType: 'application/problem+json',
          json: { status: 429, code: 'RATE_LIMITED', retryAfter: 90 },
        })
      : route.continue(),
  );
  await page.goto('/en/signin');
  await page.getByRole('textbox', { name: 'Mobile number' }).fill(limited);
  await main(page).getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(main(page).getByRole('alert')).toContainText('Too many requests');
  // A failed send keeps the number in the box.
  await expect(page.getByRole('textbox', { name: 'Mobile number' })).toHaveValue('017 0000 0000');
  await expect(main(page).getByRole('button', { name: 'Continue', exact: true })).toBeDisabled();

  // The limit is per number, so another number may be tried straight away.
  await page.getByRole('textbox', { name: 'Mobile number' }).fill('01812345678');
  await expect(main(page).getByRole('alert')).toBeHidden();
  await expect(main(page).getByRole('button', { name: 'Continue', exact: true })).toBeEnabled();
});

test('the phone tab bar steps aside so the form has the bottom of the screen', async ({
  page,
}, info) => {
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

test('a number typed and sent before the page is ready is kept and sent once it is', async ({
  page,
}) => {
  // A slow phone: the scripts arrive well after the form is on screen.
  await page.route('**/_next/static/chunks/**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    await route.continue();
  });
  await page.goto('/en/signin', { waitUntil: 'domcontentloaded' });
  await page.locator('input[type=tel]').fill(newPhone());
  await page.locator('main form button[type=submit]').click();
  await expect(page).toHaveURL(/step=code/, { timeout: 30_000 });
});

test('Back and Forward move between steps', async ({ page }) => {
  await page.goto('/en/signin');
  await main(page).getByRole('link', { name: 'Continue with email' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Use your email instead');
  await page.goBack();
  await expect(page).toHaveURL(/\/en\/signin$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Sign in to Find Space');
  await page.goForward();
  await expect(page).toHaveURL(/step=email/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Use your email instead');
});
