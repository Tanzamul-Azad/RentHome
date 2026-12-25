import { expect, test, type Page } from '@playwright/test';
import { signedIn, testAccounts } from './accounts';
import { expectNoAxeViolations } from './axe';

const main = (page: Page) => page.getByRole('main');
const section = (page: Page, name: string) => main(page).getByRole('region', { name });

test.beforeEach(async ({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

test('sign-out failures leave a retry and confirmed logout clears this tab', async ({ page }) => {
  await signedIn(page);
  await page.goto('/en/me');
  const signout = main(page).getByRole('button', { name: 'Sign out', exact: true });
  await expect(signout).toBeVisible();
  await page.evaluate(() => {
    sessionStorage.setItem('assistant', 'private');
    localStorage.setItem('bharaghor.list-draft.v1', JSON.stringify({ rent: 6777 }));
    localStorage.setItem('bharaghor.list-draft.parked', JSON.stringify({ rent: 6888 }));
  });
  await page.route('**/api/v1/auth/signout', (route) => route.abort());
  await signout.click();
  await expect(page.getByText(/may still be signed in/)).toBeVisible();
  await expect(page).toHaveURL('/en/me');
  expect(await page.evaluate(() => localStorage.getItem('bharaghor.list-draft.v1'))).toContain(
    '6777',
  );
  await page.unroute('**/api/v1/auth/signout');
  await signout.click();
  await expect(page).toHaveURL('/en');
  expect(await page.evaluate(() => sessionStorage.getItem('assistant'))).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem('bharaghor.list-draft.v1'))).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem('bharaghor.list-draft.parked'))).toBeNull();
});

test('signed out, the account page offers the way in and back', async ({ page }) => {
  await page.goto('/en/me');
  await expect(main(page).getByRole('link', { name: 'Sign in' })).toHaveAttribute(
    'href',
    '/en/signin?next=%2Fen%2Fme',
  );
  await expectNoAxeViolations(page);
});

test('a person changes their details and what they look for, and both last', async ({ page }) => {
  await signedIn(page);
  await page.goto('/en/me');
  const about = section(page, 'About you');
  await expectNoAxeViolations(page);

  await about.getByRole('button', { name: 'Change' }).click();
  await about.getByLabel('First name').fill('');
  await about.getByRole('button', { name: 'Save changes' }).click();
  await expect(about.getByLabel('First name')).toBeFocused();
  await expect(about.getByText('Enter your first name')).toBeVisible();
  await about.getByLabel('First name').fill('Farhana');
  await about.getByText('Woman', { exact: true }).click();
  await about.getByText('Student', { exact: true }).click();
  await about.getByLabel('University or college').fill('East West University');
  await about.getByText('বাংলা', { exact: true }).click();
  await expectNoAxeViolations(page);
  await about.getByRole('button', { name: 'Save changes' }).click();
  await expect(about.getByRole('button', { name: 'Change' })).toBeFocused();
  await expect(page.getByRole('banner').getByRole('button', { name: /Farhana/ })).toBeVisible();

  const looking = section(page, "What you're looking for");
  await looking.getByRole('button', { name: 'Change' }).click();
  await looking.getByText('Seat', { exact: true }).click();
  await looking.getByText('Rampura', { exact: true }).click();
  await looking.getByRole('button', { name: 'Save changes' }).click();
  await expect(looking.getByRole('button', { name: 'Change' })).toBeVisible();

  await page.reload();
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Farhana');
  await expect(about).toContainText('Student, East West University');
  await expect(about).toContainText('বাংলা');
  await expect(looking).toContainText('Seats in Rampura, open to women');
  await looking.getByRole('link', { name: 'See these places' }).click();
  await expect(page).toHaveURL('/en/search?type=seat&area=rampura&women=open');
});

test('a change made on another device is shown before it can be overwritten', async ({ page }) => {
  await signedIn(page);
  await page.goto('/en/me');
  const about = section(page, 'About you');
  await about.getByRole('button', { name: 'Change' }).click();
  await about.getByLabel('Last name').fill('Here');

  const other = await page.context().newPage();
  await other.goto('/en/me');
  const there = section(other, 'About you');
  await there.getByRole('button', { name: 'Change' }).click();
  await there.getByLabel('Last name').fill('Elsewhere');
  await there.getByRole('button', { name: 'Save changes' }).click();
  await expect(there).toContainText('Test Elsewhere');

  await about.getByRole('button', { name: 'Save changes' }).click();
  await expect(about.getByRole('alert')).toContainText('changed somewhere else');
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Test Elsewhere');
  await about.getByRole('button', { name: 'Save changes' }).click();
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Test Here');
});

test('an alert is stopped, and the account deleted for good', async ({ page }) => {
  await signedIn(page);
  await page.goto('/en/search?type=mess&area=banasree');
  await main(page)
    .getByRole('button', { name: 'Tell me when one like this is vacant' })
    .filter({ visible: true })
    .first()
    .click();
  await page.getByRole('dialog').getByRole('button', { name: 'Turn on alert' }).click();
  await expect(page.getByText('Alert on. We’ll tell you')).toBeVisible();

  await page.goto('/en/me');
  const alerts = section(page, 'Alerts');
  await alerts.getByRole('button', { name: 'Stop the alert for Mess seats in Banasree' }).click();
  await expect(alerts).toContainText('None yet');
  await page.reload();
  await expect(alerts).toContainText('None yet');

  await section(page, 'Your data').getByRole('button', { name: 'Delete my account' }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete your account?' });
  await expectNoAxeViolations(page);
  await dialog.getByRole('button', { name: 'Delete my account' }).click();
  await expect(dialog).toContainText('Tick this first');
  await dialog.getByText("I understand that this can't be undone").click();
  await dialog.getByRole('button', { name: 'Delete my account' }).click();
  await expect(page).toHaveURL('/en');
  await expect(page.getByText('Your account is deleted')).toBeVisible();
  await page.goto('/en/me');
  await expect(main(page).getByRole('link', { name: 'Sign in' })).toBeVisible();
});

test('anyone can write to the team from the help page', async ({ page }) => {
  await page.goto('/en/help#write');
  const form = section(page, 'Write to us');
  await form.getByRole('button', { name: 'Send' }).click();
  await expect(form).toContainText('Choose what it is about');
  await expect(form).toContainText('Write a few words');
  await expect(form).toContainText('Enter an email address or an 11-digit mobile number');
  await expectNoAxeViolations(page);
  await form.getByText('My data', { exact: true }).click();
  await form.getByLabel('Your message').fill('Please send me a copy of what you keep about me.');
  await form.getByLabel('Where should we answer?').fill(testAccounts.email);
  await form.getByRole('button', { name: 'Send' }).click();
  await expect(form.getByRole('status')).toHaveText(/We have your message. Its number is Q-/);
  await expect(form).toContainText(testAccounts.email);
});

test('the privacy policy is one click from sign-in, the terms and the footer', async ({ page }) => {
  await page.goto('/en/signin');
  const link = main(page).getByRole('link', { name: 'privacy policy', exact: true });
  await expect(link).toHaveAttribute('href', '/en/privacy');
  await expect(link).toHaveAttribute('target', '_blank');
  await page.goto('/en');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy policy' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacy policy');
  await expectNoAxeViolations(page);
  await main(page).getByRole('link', { name: 'Write to us' }).click();
  await expect(page).toHaveURL('/en/help#write');
});

test('a person writes how it went from the front page, changes it and takes it back', async ({
  page,
}) => {
  await signedIn(page);
  await page.goto('/en');
  await page.getByRole('link', { name: 'Write yours' }).click();
  await expect(page).toHaveURL('/en/me#story');
  const story = section(page, 'Your story');
  const words = story.getByRole('textbox', { name: 'How did it go?' });
  await words.fill('Good');
  await story.getByRole('button', { name: 'Save changes' }).click();
  await expect(words).toBeFocused();
  await expect(story.getByText('Write at least 20 characters.')).toBeVisible();
  await words.fill('I knew the whole monthly cost before I went.');
  await story.getByLabel('Area').selectOption({ label: 'Rampura' });
  await expectNoAxeViolations(page);
  await story.getByRole('button', { name: 'Save changes' }).click();
  await expect(story).toContainText('We are reading it.');

  await page.reload();
  await expect(story).toContainText('I knew the whole monthly cost before I went.');
  await expect(story).toContainText('Renter, Rampura');
  await story.getByRole('button', { name: 'Take it back' }).click();
  await expect(story.getByRole('button', { name: 'Write your story' })).toBeVisible();
});
