import { expect, test } from '@playwright/test';
import { signedIn, signedInAsLister } from './accounts';
import { expectNoAxeViolations } from './axe';

test.beforeEach(async ({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

test('a renter asks for a time to visit, the owner agrees, and both see it on top', async ({
  page,
  browser,
}) => {
  test.setTimeout(60_000);
  await signedIn(page);
  await page.goto('/en/listing/s-101');
  await page.getByRole('button', { name: 'Choose a time to visit' }).click();
  const day = page.getByRole('group', { name: 'Day' }).getByRole('radio').nth(2);
  await day.check({ force: true });
  await page.getByRole('radio', { name: '5:00 pm' }).check({ force: true });
  await expectNoAxeViolations(page);
  await page.getByRole('button', { name: /^Ask for .*5:00 pm$/ }).click();
  await page.getByRole('link', { name: 'Open the conversation' }).click();
  await expect(page).toHaveURL(/\/en\/messages\/c-/);
  await expect(page.getByText('Waiting for an answer.')).toBeVisible();

  const lister = await browser.newContext();
  const desk = await lister.newPage();
  await signedInAsLister(desk);
  await desk.goto(page.url());
  await desk.getByRole('button', { name: 'Yes, it is still vacant.' }).click();
  await expect(desk.getByRole('textbox', { name: 'Write a message' })).toHaveValue(
    'Yes, it is still vacant.',
  );
  await desk.getByRole('button', { name: 'Agree', exact: true }).click();
  await expect(desk.getByText(/^You agreed to .*5:00 pm\.$/).last()).toBeVisible();

  await expect(page.getByText(/^Visit agreed for .*5:00 pm$/)).toBeVisible({ timeout: 15_000 });
  await expectNoAxeViolations(page);
  await page.reload();
  await page.getByRole('button', { name: 'Cancel the visit' }).click();
  await expect(page.getByText('This visit was cancelled.')).toBeVisible();
  await expect(page.getByText(/^Visit agreed for/)).toHaveCount(0);
  await lister.close();
});
