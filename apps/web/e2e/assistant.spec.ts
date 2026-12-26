import { test, expect, type Page } from '@playwright/test';
import { signedIn } from './accounts';
import { expectNoAxeViolations } from './axe';

/** The assistant beside the page on wide screens. Phones: assistant-phone.spec.ts. */

const panel = (page: Page, name = 'Ask Find Space') => page.getByRole('dialog', { name });

async function ask(page: Page, question: string) {
  const input = panel(page).getByRole('textbox');
  await input.fill(question);
  await input.press('Enter');
}

async function askFromLanding(page: Page, question: string) {
  await page.goto('/en');
  await page.locator('.preloader').waitFor({ state: 'hidden' });
  await page.locator('.landing .search').getByRole('button', { name: 'Ask Find Space' }).click();
  const line = page.locator('.landing .words').getByRole('textbox');
  await line.fill(question);
  await line.press('Enter');
}

test.beforeEach(({ isMobile }) => {
  test.skip(isMobile, 'The panel beside the page is the wide layout.');
});

test('a question asked on the landing page is answered with homes', async ({ page }) => {
  await askFromLanding(page, 'room in Rampura under 15000');

  const answer = panel(page).getByRole('log');
  await expect(answer).toContainText('Rooms in Rampura, up to ৳15,000 a month');
  await expect(answer.getByRole('link', { name: /^Room in/ }).first()).toBeVisible();

  // The conversation goes along to the home and survives a reload.
  await answer
    .getByRole('link', { name: /^Room in/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/en\/listing\//);
  await expectNoAxeViolations(page);
  await expect(answer).toContainText('room in Rampura under 15000');
  await page.reload();
  await expect(panel(page)).toBeHidden();
  await page.getByRole('button', { name: 'Ask Find Space' }).click();
  await expect(answer).toContainText('room in Rampura under 15000');
});

test('the results follow the conversation, one question after another', async ({ page }) => {
  await page.goto('/en/search');
  const open = page.getByRole('button', { name: 'Ask Find Space' });
  await open.click();
  await expect(panel(page).getByRole('textbox')).toBeFocused();
  await ask(page, 'seat for women');
  await expect(page).toHaveURL(/type=seat/);
  await panel(page).getByRole('button', { name: 'Cheapest first' }).click();
  await expect(page).toHaveURL(/type=seat.*sort=price|sort=price.*type=seat/);

  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
  await expect(open).toBeFocused();
});

test('it knows the home that is open, and where things are on the site', async ({ page }) => {
  await page.goto('/en/listing/s-101');
  await page.getByRole('button', { name: 'Ask Find Space' }).click();
  await panel(page).getByRole('button', { name: 'How much advance does this one need?' }).click();
  const answer = panel(page).getByRole('log');
  await expect(answer).toContainText('৳17,600');
  await ask(page, 'I want to report this listing');
  await expect(answer.getByRole('link', { name: 'Report a problem' })).toHaveAttribute(
    'href',
    '/en/help?listing=s-101#report',
  );
});

test('an alert starts from an answer, signed out and signed in', async ({ page }) => {
  await askFromLanding(page, 'flat in Uttara under 5000');
  const answer = panel(page).getByRole('log');
  await expect(answer).toContainText('Nothing vacant matches this right now');
  await answer.getByRole('button', { name: 'Tell me when one like this is vacant' }).click();
  const signIn = page.getByRole('dialog').getByRole('link', { name: /^Sign in/ });
  const next = new URL((await signIn.getAttribute('href')) ?? '', 'http://x').searchParams.get(
    'next',
  );
  // Signing in comes back to the search itself, with the alert open.
  expect(next).toMatch(/^\/en\/search\?.*area=uttara.*alert=1/);

  await signedIn(page);
  await page.goto(next ?? '');
  const dialog = page.getByRole('dialog', { name: 'Hear when a home like this is vacant' });
  await expect(dialog).toContainText('Flats in Uttara, up to ৳5,000 a month');
  await dialog.getByRole('button', { name: 'Turn on alert' }).click();
  await expect(page.getByText(/^Alert on\. /)).toBeVisible();
});

test('homes an alert found are news until they are opened', async ({ page }) => {
  await signedIn(page);
  let seen = false;
  await page.route('**/api/v1/me/alerts', (route) =>
    route.fulfill({
      json: {
        alerts: [
          {
            id: 'news-1',
            query: 'area=rampura&type=seat',
            channels: { sms: false, email: true },
            frequency: 'instant',
            createdAt: '2026-12-20T09:00:00Z',
            newPlaces: seen ? [] : ['s-101'],
          },
        ],
      },
    }),
  );
  await page.route('**/api/v1/me/alerts/news-1/seen', (route) => {
    seen = true;
    return route.fulfill({ status: 204 });
  });
  await page.goto('/en/search');
  const open = page.getByRole('button', { name: /^Ask Find Space/ });
  await expect(open).toContainText('1 new');
  await open.click();
  await panel(page).getByRole('link', { name: 'A home you were waiting for is vacant' }).click();
  await expect(page).toHaveURL(/\/en\/listing\/s-101$/);
  await expect.poll(() => seen).toBe(true);
  await expect(panel(page).getByRole('link', { name: /^A home you were waiting/ })).toBeHidden();
});

test('a failed question can be sent again, in Bangla too', async ({ page }) => {
  await page.route('**/api/v1/assistant', (route) =>
    route.request().method() === 'POST' ? route.abort() : route.continue(),
  );
  await page.goto('/bn/search');
  await page.getByRole('button', { name: 'জিজ্ঞেস করুন' }).click();
  const input = panel(page, 'জিজ্ঞেস করুন').getByRole('textbox');
  await input.fill('ধানমন্ডিতে ফ্ল্যাট');
  await input.press('Enter');
  const problem = panel(page, 'জিজ্ঞেস করুন').getByRole('alert');
  await expect(problem).toBeVisible();
  await page.unroute('**/api/v1/assistant');
  await problem.getByRole('button').click();
  await expect(problem).toBeHidden();
  await expect(panel(page, 'জিজ্ঞেস করুন').getByRole('log')).toContainText('ধানমন্ডি এলাকায় ফ্ল্যাট');
  await expectNoAxeViolations(page);
});
