import { test, expect, type Page } from '@playwright/test';
import { signedInAsAdmin, signedInAsReviewer, someoneElse, uniqueName } from './accounts';
import { expectNoAxeViolations } from './axe';

/** Opens a section by its address, as a link from a colleague would. */
async function open(page: Page, section: string) {
  await page.goto('about:blank');
  await page.goto(`/en/admin#${section}`);
}

const said = (page: Page) => page.locator('main p[role=status]').first();

async function openPerson(page: Page, name: string) {
  await open(page, 'people');
  await page.getByLabel('Name, phone, email or code').fill(name);
  await page.getByRole('link', { name: new RegExp(name) }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

/** The newest line of the log that `text` is in. */
async function expectLogged(page: Page, action: string, text: string) {
  await open(page, 'log');
  await page.getByLabel('What', { exact: true }).selectOption(action);
  await expect(page.getByRole('listitem').filter({ hasText: text }).first()).toContainText(action);
}

test('a reviewer sees only the work of a reviewer', async ({ page }) => {
  await signedInAsReviewer(page);
  await page.goto('/en/admin');
  await expect(page.getByRole('heading', { name: 'How the service is doing' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Renters and owners in touch' })).toBeVisible();
  const sections = page.getByRole('navigation', { name: 'Admin' });
  await expect(sections.getByRole('button')).toHaveText([/Overview/, /Places/, /Complaints/]);
  await expectNoAxeViolations(page);
  // An address they may not open leads to what they may.
  await open(page, 'money');
  await expect(page.getByRole('heading', { name: 'How the service is doing' })).toBeVisible();
});

test('phones reach the last sections through More', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Wider screens show every section.');
  await signedInAsAdmin(page);
  await page.goto('/en/admin');
  const sections = page.getByRole('navigation', { name: 'Admin' });
  await expect(sections.getByRole('button')).toHaveCount(5);
  const more = sections.getByRole('button', { name: /More/ });
  await expect(more).not.toHaveAttribute('aria-current');
  await more.click();
  const sheet = page.getByRole('dialog', { name: 'More' });
  await expect(sheet.getByRole('listitem')).toHaveText([/Stories/, /People/, /Money/, /Log/]);
  await expectNoAxeViolations(page);
  await sheet.getByRole('button', { name: 'People' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'People' })).toBeVisible();
  await expect(sheet).toHaveCount(0);
  await expect(more).toHaveAttribute('aria-current', 'true');
});

test('back returns from an open complaint to the list', async ({ page, isMobile }) => {
  await signedInAsReviewer(page);
  await open(page, 'reports');
  const row = page.getByRole('button', { name: /R-|ago/ }).last();
  await row.click();
  await expect(page).toHaveURL(/#reports\/open\/R-/);
  await expect(page.getByLabel('Why you decide this')).toBeVisible();
  // A reload, or a link sent to a colleague, opens the same complaint.
  await page.reload();
  await expect(page.getByLabel('Why you decide this')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#reports$/);
  await expect(row).toBeVisible();
  if (isMobile) await expect(page.getByLabel('Why you decide this')).toBeHidden();
});

test('a question from the help page is answered once', async ({ page, baseURL }) => {
  const renter = await someoneElse(baseURL ?? '');
  const text = `How do I change my number? ${renter.name}`;
  await renter.call('POST', '/v1/questions', { topic: 'account', text, replyTo: '01900000000' });
  await signedInAsAdmin(page);
  await open(page, 'questions');
  const search = page.getByLabel('Search these questions');
  if (await search.isVisible()) await search.fill(renter.name);
  await page.getByRole('button', { name: new RegExp(renter.name) }).click();
  await page.getByRole('button', { name: 'Save the answer' }).click();
  await expect(page.getByText('Write the answer first.')).toBeVisible();
  await page.getByLabel('Your answer').fill(`Open your account page, ${renter.name}.`);
  await expectNoAxeViolations(page);
  await page.getByRole('button', { name: 'Save the answer' }).click();
  await expect(said(page)).toContainText('is saved');

  await page.reload();
  await page.getByRole('button', { name: 'Answered', exact: true }).click();
  await page.getByRole('button', { name: new RegExp(renter.name) }).click();
  await expect(page.getByText(`Open your account page, ${renter.name}.`)).toBeVisible();
  await renter.close();
});

test('a suspended person is signed out until they are allowed again', async ({ page, baseURL }) => {
  const renter = await someoneElse(baseURL ?? '');
  expect(await renter.status('/v1/me')).toBe(200);
  await signedInAsAdmin(page);
  await openPerson(page, renter.name);

  // The number is masked until asked for.
  await expect(page.getByText(/^019•+\d{3}$/)).toBeVisible();
  await page.getByRole('button', { name: 'Show in full' }).click();
  await expect(page.getByRole('link', { name: /^019\d{8}$/ })).toBeVisible();
  await expectNoAxeViolations(page);

  await page.getByRole('button', { name: 'Suspend this account' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Reason').fill(`Asked for money, ${renter.name}`);
  await expectNoAxeViolations(page);
  await dialog.getByRole('button', { name: 'Suspend this account' }).click();
  await expect(said(page)).toHaveText(`${renter.name} is suspended.`);
  expect(await renter.status('/v1/me')).not.toBe(200);

  await page.reload();
  await page.getByRole('button', { name: 'Allow this account again' }).click();
  await dialog.getByLabel('Reason').fill('Cleared after a call');
  await dialog.getByRole('button', { name: 'Allow this account again' }).click();
  await expect(said(page)).toHaveText(`${renter.name} can sign in again.`);
  await expectLogged(page, 'Suspended an account', renter.name);
  await renter.close();
});

test('an admin gives a role, and it opens that part of the console', async ({
  page,
  browser,
  baseURL,
}) => {
  const helper = await someoneElse(baseURL ?? '');
  await signedInAsAdmin(page);
  await openPerson(page, helper.name);
  const role = page.getByLabel('Role in our team');
  await role.selectOption('Finance');
  await page.getByRole('button', { name: 'Save the role' }).click();
  await expect(said(page)).toHaveText(`${helper.name} now has the role: Finance.`);

  const theirs = await browser.newContext({
    baseURL: baseURL ?? '',
    storageState: await helper.state(),
  });
  const desk = await theirs.newPage();
  await desk.goto('/en/admin');
  await expect(
    desk.getByRole('navigation', { name: 'Admin' }).getByRole('button', { name: 'Money' }),
  ).toBeVisible();
  await expect(desk.getByRole('button', { name: 'People', exact: true })).toHaveCount(0);

  await role.selectOption('No role');
  await page.getByRole('button', { name: 'Save the role' }).click();
  await expect(said(page)).toHaveText(`${helper.name} now has the role: No role.`);
  await desk.reload();
  await expect(desk.getByRole('heading', { name: 'This page is for our team' })).toBeVisible();
  await theirs.close();
  await helper.close();
});

test('an amount is written down, then undone without being erased', async ({ page }) => {
  const note = uniqueName('Test entry ');
  await signedInAsAdmin(page);
  await open(page, 'money');
  await page.getByRole('button', { name: 'Write down an amount' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Write it down' }).click();
  await expect(dialog.getByText(/Write a whole amount/)).toBeVisible();
  await dialog.getByLabel('Amount in taka').fill('১,২৩৪');
  await dialog.getByLabel(/^Note/).fill(note);
  await expectNoAxeViolations(page);
  await dialog.getByRole('button', { name: 'Write it down' }).click();
  await expect(said(page)).toContainText('৳1,234 is written down');

  await page.reload();
  const entry = page.getByRole('listitem').filter({ hasText: note });
  await expect(entry).toContainText('−৳1,234');
  await expectNoAxeViolations(page);
  await entry.getByRole('button', { name: /^Undo/ }).click();
  await dialog.getByLabel('What was wrong?').fill(`Wrong day, ${note}`);
  await dialog.getByRole('button', { name: 'Undo it' }).click();
  await expect(said(page)).toContainText('is undone');
  await expect(entry.filter({ hasText: 'Undone' })).toHaveCount(1);
  await expect(entry.filter({ hasText: 'Undoes' })).toContainText('+৳1,234');
  await expect(entry.getByRole('button')).toHaveCount(0);
});

test('a story shows on the site only after we read it', async ({ page, baseURL }) => {
  const renter = await someoneElse(baseURL ?? '');
  const text = `I found a room near my office in two days. ${renter.name}`;
  await renter.call('POST', '/v1/me/story', { role: 'renter', text, area: 'rampura' });
  await signedInAsAdmin(page);
  await open(page, 'stories');
  const story = page.getByRole('listitem').filter({ hasText: text });
  await expectNoAxeViolations(page);
  await story.getByRole('button', { name: 'Show on the site' }).click();
  await expect(story).toHaveCount(0);
  const shown = async () => JSON.stringify(await renter.call('GET', '/v1/stories')).includes(text);
  expect(await shown()).toBe(true);

  await page.getByRole('button', { name: 'On the site' }).click();
  await story.getByRole('button', { name: 'Take off the site' }).click();
  await expect(story).toHaveCount(0);
  expect(await shown()).toBe(false);
  await renter.close();
});

test('any place is found, and taking one down needs a note', async ({ page }) => {
  await signedInAsAdmin(page);
  await open(page, 'places/all');
  await page.getByLabel('State', { exact: true }).selectOption('In search');
  await page.getByLabel(/^Code, area/).fill('dhanmondi');
  const first = page.locator('main li').first();
  await expect(first).toContainText('Dhanmondi');
  await expectNoAxeViolations(page);
  await first.getByRole('button', { name: 'Take down' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Take it down' }).click();
  await expect(page.getByText('Write a few words first.')).toBeVisible();
  await expectNoAxeViolations(page);
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(first).toContainText('In search');
});
