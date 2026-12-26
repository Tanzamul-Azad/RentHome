import { join } from 'node:path';
import { expect, test, type Browser, type Page } from '@playwright/test';
import type { ListerPlace } from '@findspace/contracts';
import { signedIn, signedInAsAdmin, signedInAsReviewer } from './accounts';

const picture = (name: string) => join(__dirname, '../public/sample', name);
const gone = 'This place is no longer here.';
const search = '/en/search?area=uttara&type=room';

/** Someone at their own device. */
async function person(browser: Browser, signIn: (page: Page) => Promise<unknown>) {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  // A step that cannot go on says which one it was, long before the test's own limit.
  page.setDefaultTimeout(10_000);
  await signIn(page);
  return page;
}

const get = async <T>(page: Page, path: string) =>
  (await (await page.request.get(`/api${path}`)).json()) as T;

test('a place from the owner’s form to a renter’s alert, a visit, a complaint and its end', async ({
  browser,
  isMobile,
}) => {
  test.skip(isMobile, 'The same requests; the phone layouts have their own tests.');
  test.setTimeout(90_000);
  const [renter, owner, reviewer, admin, guest] = await Promise.all([
    person(browser, (page) => signedIn(page)),
    person(browser, (page) => signedIn(page)),
    person(browser, signedInAsReviewer),
    person(browser, signedInAsAdmin),
    person(browser, async () => undefined),
  ]);

  await test.step('the renter asks to hear about rooms in Uttara', async () => {
    await renter.goto(search);
    await renter
      .getByRole('button', { name: 'Tell me when one like this is vacant' })
      .first()
      .click();
    const dialog = renter.getByRole('dialog');
    await dialog.getByText('As soon as one is vacant').click();
    await dialog.getByRole('button', { name: 'Turn on alert' }).click();
    await expect(renter.getByText(/^Alert on\. /)).toBeVisible();
  });

  const id = await test.step('the owner fills the form, adds photos and sends it', async () => {
    await owner.goto('/en/list/place');
    const main = owner.getByRole('main');
    const next = main.locator('form button[type=submit]');
    await main.getByLabel('Area', { exact: true }).selectOption('uttara');
    await owner.locator('input[name=category][value=room]').locator('..').click();
    for (const name of ['block', 'bathroom', 'gender'])
      await main.locator(`input[name=${name}]`).first().locator('..').click();
    await owner.locator('[name=floor]').fill('4');
    await owner.locator('[name=floors]').fill('6');
    await next.click();
    await owner.locator('[name=rent]').fill('9100');
    await next.click();
    await expect(owner).toHaveURL('/en/list/review');
    await owner.locator('[name=available]').fill('2027-01-01');
    await main.getByLabel('I own this place').check();
    await main.getByText('Signed-in renters may ask for my number').click();
    await main.getByText('WhatsApp is fine too').click();
    await main
      .getByLabel('Add photos: The room')
      .setInputFiles([
        picture('photo-1732347211762-7dcb2f1a5fc8.webp'),
        picture('photo-1722607760671-0b3555fe53eb.webp'),
      ]);
    await expect(main.getByRole('img')).toHaveCount(2);
    await next.click();
    await expect(owner.getByRole('heading', { name: 'Sent for review' })).toBeVisible();
    const { places } = await get<{ places: ListerPlace[] }>(owner, '/v1/me/places');
    expect(places).toHaveLength(1);
    expect(places[0]).toMatchObject({ review: 'in_review', rent: 9100 });
    expect(places[0]?.photos).toHaveLength(2);
    return places[0]?.id ?? '';
  });

  await test.step('nobody can see it before a person has checked it', async () => {
    await guest.goto(`/en/listing/${id}`);
    await expect(guest.getByRole('heading', { name: gone })).toBeVisible();
  });

  await test.step('the reviewer records a check and lets it through', async () => {
    await reviewer.goto(`/en/admin#places/waiting/${id}`);
    await reviewer.getByRole('button', { name: 'Record for today: Owner permission' }).click();
    await expect(reviewer.getByText('Check saved.')).toBeVisible();
    for (const label of ['Visited', 'Photos on site']) {
      await reviewer.getByRole('button', { name: 'Record for today: ' + label }).click();
      await expect(
        reviewer.getByRole('button', { name: 'Record for today: ' + label }),
      ).toHaveCount(0);
    }
    await reviewer.getByRole('button', { name: 'Approve' }).click();
    await expect(reviewer.getByText(/is approved/)).toBeVisible();
  });

  await test.step('the renter hears, finds it, saves it and writes', async () => {
    await expect
      .poll(async () => {
        const { alerts } = await get<{ alerts: { newPlaces: string[] }[] }>(
          renter,
          '/v1/me/alerts',
        );
        return alerts[0]?.newPlaces;
      })
      .toContain(id);
    await renter.goto(search);
    await expect(renter.locator(`main a[href*="/listing/${id}"]`).first()).toBeVisible();
    await renter.goto(`/en/listing/${id}`);
    await expect(renter.getByRole('main')).toContainText('Owner permission');
    // The number leaves the API only with this tap, and goes to WhatsApp alone.
    await renter.context().route('https://wa.me/**', (route) => route.fulfill({ body: 'chat' }));
    const [chat] = await Promise.all([
      renter.waitForEvent('popup'),
      renter.getByRole('button', { name: 'WhatsApp' }).click(),
    ]);
    await expect(chat).toHaveURL(/^https:\/\/wa\.me\/88019\d{8}\?text=Hello/);
    await chat.close();
    await renter.getByRole('textbox', { name: /Your message/ }).fill('Is it still vacant?');
    await renter.getByRole('button', { name: 'Send message' }).click();
    await expect(renter.getByRole('link', { name: 'Open the conversation' })).toBeVisible();
  });

  await test.step('the owner sees the question, rents it out, then opens it again', async () => {
    await owner.goto('/en/host');
    const card = owner.locator('article');
    await expect(card).toContainText('Is it still vacant?');
    await card.getByRole('button', { name: 'Mark rented' }).click();
    await expect(owner.getByText('Availability updated')).toBeVisible();
    await guest.goto(search);
    await expect(guest.getByRole('main')).toContainText('listings');
    await expect(guest.locator(`main a[href*="/listing/${id}"]`)).toHaveCount(0);
    await card.getByRole('button', { name: 'Make available' }).click();
    await expect(card.getByRole('button', { name: 'Mark rented' })).toBeVisible();
    await guest.reload();
    await expect(guest.locator(`main a[href*="/listing/${id}"]`).first()).toBeVisible();
  });

  await test.step('the renter complains, and the admin takes the place down', async () => {
    await renter.goto(`/en/help?listing=${id}#report`);
    const form = renter.locator('#report');
    await form.getByText('Suspected scam', { exact: true }).click();
    await form.getByRole('textbox', { name: /^Details/ }).fill('Asked for money before a visit.');
    await form.getByRole('button', { name: 'Send report' }).click();
    const said = await form.getByRole('status').textContent();
    const reference = /R-[0-9A-Z]{8}/.exec(said ?? '')?.[0] ?? '';
    expect(reference).not.toBe('');

    await admin.goto(`/en/admin#reports/open/${reference}`);
    await expect(admin.getByRole('main')).toContainText('Asked for money before a visit.');
    await admin.getByLabel('Why you decide this').fill('Called the owner. Money was asked for.');
    await admin.getByRole('button', { name: 'Take the place down' }).click();
    await expect(admin.getByText(`Complaint ${reference} is closed.`)).toBeVisible();
    await admin.goto('/en/admin#log');
    await expect(admin.getByRole('main')).toContainText(reference);
  });

  await test.step('it is gone for renters, and its owner reads why', async () => {
    await guest.goto(search);
    await expect(guest.locator(`main a[href*="/listing/${id}"]`)).toHaveCount(0);
    await guest.goto(`/en/listing/${id}`);
    await expect(guest.getByRole('heading', { name: gone })).toBeVisible();
    await owner.goto('/en/host');
    await expect(owner.locator('article')).toContainText('Called the owner. Money was asked for.');
    const { places } = await get<{ places: ListerPlace[] }>(owner, '/v1/me/places');
    expect(places[0]?.review).toBe('rejected');
  });
});
