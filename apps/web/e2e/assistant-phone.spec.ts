import { test, expect, type Page } from '@playwright/test';
import { signedIn } from './accounts';
import { expectNoAxeViolations } from './axe';

/** The assistant on phones: a sheet over the page, opened from the bottom bar. */

const panel = (page: Page, name = 'Ask FindSpace') => page.getByRole('dialog', { name });
const tab = (page: Page) =>
  page.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name: /^Ask/ });

async function ask(page: Page, question: string) {
  await panel(page).getByRole('textbox').fill(question);
  await panel(page).getByRole('button', { name: 'Send' }).click();
}

test.beforeEach(({ isMobile }) => {
  test.skip(!isMobile, 'The sheet over the page is the phone layout.');
});

test('the tab opens a sheet with questions to start from, and gets the focus back', async ({
  page,
}) => {
  await page.goto('/en/help');
  await tab(page).click();
  // The keyboard stays closed, so the first questions are in sight.
  await expect(panel(page)).toBeFocused();
  const size = page.viewportSize();
  await expect
    .poll(() => panel(page).boundingBox())
    .toEqual({ x: 0, y: 0, width: size?.width, height: size?.height });
  await expectNoAxeViolations(page);

  await panel(page)
    .getByRole('button', { name: 'What does a room in Rampura usually cost?' })
    .tap();
  const log = panel(page).getByRole('log');
  await expect(log).toBeFocused();
  await expect(log).toContainText(/rooms mostly cost ৳[\d,]+ to ৳[\d,]+ a month/);
  await expectNoAxeViolations(page);

  await panel(page).getByRole('button', { name: 'Close' }).click();
  await expect(panel(page)).toBeHidden();
  await expect(tab(page)).toBeFocused();
});

test('it keeps its writing line above the on-screen keyboard', async ({ page }) => {
  const keyboard = 320;
  await page.addInitScript(() => {
    const view = Object.assign(new EventTarget(), { offsetTop: 0, scale: 1, height: innerHeight });
    Object.defineProperty(window, 'visualViewport', { value: view });
  });
  await page.goto('/en/help');
  await tab(page).click();
  const input = panel(page).getByRole('textbox');
  await input.tap();
  const left = await page.evaluate((covered) => {
    const view = window.visualViewport as unknown as EventTarget & { height: number };
    view.height = innerHeight - covered;
    view.dispatchEvent(new Event('resize'));
    return view.height;
  }, keyboard);
  await expect
    .poll(async () => {
      const box = await input.boundingBox();
      return box ? box.y + box.height : null;
    })
    .toBeLessThan(left);
  await expect(input).toBeFocused();
});

test('it is in the bottom bar of a home, and a page it opens is not under it', async ({ page }) => {
  await page.goto('/en/listing/s-101');
  await page.getByRole('button', { name: 'Ask FindSpace' }).click();
  await panel(page).getByRole('button', { name: 'How much advance does this one need?' }).tap();
  await expect(panel(page).getByRole('log')).toContainText('advance');
  await ask(page, 'seat for women');
  await expect(panel(page).getByRole('link', { name: /^See all/ })).toBeVisible();
  await panel(page)
    .getByRole('link', { name: /^Seat in/ })
    .last()
    .click();
  await expect(page).toHaveURL(/\/en\/listing\/(?!s-101$)/);
  await expect(panel(page)).toBeHidden();
});

test('signing in for an alert leaves the sheet behind', async ({ page }) => {
  await page.goto('/en/search');
  await tab(page).click();
  await ask(page, 'flat in Uttara under 5000');
  const bell = panel(page).getByRole('button', { name: 'Tell me when one like this is vacant' });
  await bell.click();
  const prompt = page.getByRole('dialog', { name: 'Sign in to get alerts' });
  await expect(prompt).toBeInViewport();
  await prompt.getByRole('button', { name: 'Not now' }).click();
  await expect(bell).toBeFocused();

  await bell.click();
  await prompt.getByRole('link').click();
  await expect(page).toHaveURL(/\/en\/signin\?next=/);
  await expect(panel(page)).toBeHidden();
});

test('an alert is turned on over the sheet', async ({ page }) => {
  await signedIn(page);
  await page.goto('/en/search');
  await tab(page).click();
  await ask(page, 'flat in Uttara under 5000');
  const bell = panel(page).getByRole('button', { name: 'Tell me when one like this is vacant' });
  await bell.click();
  const dialog = page.getByRole('dialog', { name: 'Hear when a home like this is vacant' });
  await expect(dialog).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(bell).toBeFocused();

  await bell.click();
  await dialog.getByRole('button', { name: 'Turn on alert' }).click();
  await expect(panel(page).getByText('Alert on', { exact: false })).toBeVisible();
  await expect(panel(page).getByRole('button', { name: 'Change' })).toBeFocused();
});

test('the tab says when an alert found something', async ({ page }) => {
  await signedIn(page);
  await page.route('**/api/v1/me/alerts', (route) =>
    route.fulfill({
      json: {
        alerts: [
          {
            id: 'news-1',
            query: 'area=rampura&type=seat',
            channels: { sms: true, email: false },
            frequency: 'instant',
            createdAt: '2026-12-20T09:00:00Z',
            newPlaces: ['s-101'],
          },
        ],
      },
    }),
  );
  await page.goto('/en/help');
  await expect(tab(page)).toHaveAccessibleName(/^Ask\s*, 1 new$/);
  await tab(page).click();
  await expect(
    panel(page).getByRole('link', { name: 'A home you were waiting for is vacant' }),
  ).toBeVisible();
});

test('a question from the landing page opens the sheet, and closing it keeps the keyboard away', async ({
  page,
}) => {
  await page.goto('/en');
  const line = page.locator('.landing .words input');
  // The button answers once React has taken the page over.
  await expect(async () => {
    await page.locator('.landing').getByRole('button', { name: 'Ask FindSpace' }).click();
    await expect(line).toBeVisible({ timeout: 1000 });
  }).toPass();
  await line.fill('room in Rampura under 15000');
  await line.press('Enter');
  await expect(panel(page).getByRole('log')).toContainText('Rooms in Rampura');
  await panel(page).getByRole('button', { name: 'Close' }).click();
  await expect(panel(page)).toBeHidden();
  await expect(line).not.toBeFocused();
});
