import { expect, test } from '@playwright/test';
import { signUp, call } from './accounts';

test('only the owner can authorise a representative and withdraw the listing', async ({
  page,
  browser,
}) => {
  const phone = await signUp(page.request, 'Owner');
  const agent = await browser.newContext();
  try {
    await signUp(agent.request, 'Rina');
    const listing = (await call(agent.request, 'POST', '/v1/me/places', {
      authority: 'agent',
      category: 'seat',
      block: 'east-rampura',
      gender: 'any',
      rent: 5000,
      availableFrom: new Date().toISOString().slice(0, 10),
      floor: 3,
      floors: 6,
      bathroom: 'shared',
    })) as { id: string; version: number };
    const url = '/v1/me/places/' + listing.id;
    await call(agent.request, 'POST', url + '/submit', {
      version: listing.version,
      ownerPhone: phone,
    });
    await page.goto('/en/host');
    await expect(page.getByText('Request to list on your behalf')).toBeVisible();
    await page.getByRole('button', { name: 'Allow for 90 days' }).click();
    await expect(page.getByText('Active permission')).toBeVisible();
    await page.goto('/bn/host');
    await page.getByRole('button', { name: 'অনুমতি বাতিল করুন' }).click();
    await expect(page.getByText('সক্রিয় অনুমতি')).toHaveCount(0);
    await expect
      .poll(async () => ((await call(agent.request, 'GET', url)) as { review: string }).review)
      .toBe('draft');
  } finally {
    await agent.close();
  }
});
