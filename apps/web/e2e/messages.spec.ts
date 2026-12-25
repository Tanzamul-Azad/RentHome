import { expect, test } from '@playwright/test';
import { newPhone, signedIn, signedInAsLister } from './accounts';
import { expectNoAxeViolations } from './axe';

test.beforeEach(async ({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

test('a question keeps its words through sign-in', async ({ page }) => {
  await page.goto('/en/listing/s-101');
  await page.getByRole('button', { name: 'Is it still vacant?' }).click();
  await page.getByRole('link', { name: 'Sign in to send' }).click();
  await expect(page).toHaveURL('/en/signin?next=%2Fen%2Flisting%2Fs-101');
  await signedIn(page);
  await page.goto('/en/listing/s-101');
  await expect(page.getByRole('textbox', { name: /Your message/ })).toHaveValue(
    'Is it still vacant?',
  );
});

test('a renter asks, the owner answers, and a blocked owner can no longer write', async ({
  page,
  browser,
  isMobile,
}) => {
  const question = `Can I come on Friday? ${newPhone()}`;
  await signedIn(page);
  await page.goto('/en/listing/s-101');
  await page.getByRole('textbox', { name: /Your message/ }).fill(question);
  await page.getByRole('button', { name: 'Send message' }).click();
  await page.getByRole('link', { name: 'Open the conversation' }).click();
  await expect(page).toHaveURL(/\/en\/messages\/c-/);
  await expect(page.getByRole('main').getByText(question).last()).toBeVisible();
  const conversation = page.url();

  const lister = await browser.newContext();
  const desk = await lister.newPage();
  await signedInAsLister(desk);
  await desk.goto(conversation);
  const reply = desk.getByRole('textbox', { name: 'Write a message' });
  await reply.fill('Yes, after 5 pm. Send 500 by bKash first.');
  // On a phone, Enter starts a new line and the button sends.
  if (isMobile) await desk.getByRole('button', { name: 'Send', exact: true }).click();
  else await reply.press('Enter');
  await expect(reply).toHaveValue('');

  // The open conversation picks the answer up by itself, with a warning about the money.
  await expect(page.getByText('Yes, after 5 pm.', { exact: false }).last()).toBeVisible({
    timeout: 15_000,
  });
  await expect(
    page.getByText('Never send money before you have seen the place.').first(),
  ).toBeVisible();
  await expectNoAxeViolations(page);

  await page.getByRole('button', { name: 'More about this conversation' }).click();
  await page.getByRole('menuitem', { name: 'Block this person' }).click();
  await expect(page.getByText('You blocked this person', { exact: false })).toBeVisible();
  await desk.reload();
  await expect(desk.getByText('You can no longer write in this conversation.')).toBeVisible();
  await expect(reply).toHaveCount(0);
  await lister.close();
});

test('nobody else can open a conversation', async ({ page, browser }) => {
  const words = `Is the kitchen shared? ${newPhone()}`;
  await signedIn(page);
  await page.goto('/en/listing/s-101');
  await page.getByRole('textbox', { name: /Your message/ }).fill(words);
  await page.getByRole('button', { name: 'Send message' }).click();
  await page.getByRole('link', { name: 'Open the conversation' }).click();
  await expect(page).toHaveURL(/\/en\/messages\/c-/);

  const other = await browser.newContext();
  const stranger = await other.newPage();
  await signedIn(stranger);
  await stranger.goto(page.url());
  await expect(stranger.getByRole('main')).toBeVisible();
  await expect(stranger.getByText(words)).toHaveCount(0);
  await other.close();
});
