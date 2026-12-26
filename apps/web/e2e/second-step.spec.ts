import { test, expect } from '@playwright/test';
import { signedInAsAdmin } from './accounts';
import { expectNoAxeViolations } from './axe';

// The API's side (real codes, locks, used codes) is tested in modules/identity/tests. Here it is
// played, because every test shares the sample staff and a real code works only once.
const key = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP';
const link = `otpauth://totp/Find%20Space%3Aadmin?secret=${key}&issuer=Find%20Space`;

test('staff set the app up, and the console opens with a code', async ({ page }) => {
  await signedInAsAdmin(page);
  let passed = false;
  await page.route('**/api/v1/staff/second-step', async (route) => {
    if (route.request().method() === 'POST') {
      const { code } = route.request().postDataJSON() as { code: string };
      if (code !== '246810') {
        const problem = { status: 400, code: 'WRONG_CODE' };
        await route.fulfill({
          status: 400,
          contentType: 'application/problem+json',
          body: JSON.stringify(problem),
        });
        return;
      }
      passed = true;
    }
    const asked = { passed: false, ready: false, key, link };
    await route.fulfill({
      json: passed ? { passed: true, ready: true, key: null, link: null } : asked,
    });
  });

  await page.goto('/en/admin');
  await expect(
    page.getByRole('heading', { name: 'Protect the console with your phone' }),
  ).toBeVisible();
  await expect(page.getByRole('banner').getByText('Kamal')).toBeVisible();
  await expectNoAxeViolations(page);
  const code = page.getByLabel('6-digit code', { exact: true });
  await code.fill('111111');
  await expect(page.getByText('That code did not match.')).toBeVisible();
  await code.fill('246810');
  await expect(page.getByRole('heading', { name: 'How the service is doing' })).toBeVisible();
});
