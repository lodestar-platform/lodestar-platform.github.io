// Search must work whatever the template's site, under the same domain, answers for its own search index.
import { expect, test } from '@playwright/test';

test('search works while the template index answers 404, and each result names its site', async ({ page }) => {
  await page.route('**/fullstack_template/**', (route) => route.fulfill({ status: 404, body: 'not found' }));
  await page.goto('/run/repositories/');
  await page.locator('button[data-open-modal]').click();
  await page.locator('#starlight__search input').fill('drift');
  const results = page.locator('#starlight__search .pagefind-ui__result');
  await expect(results.filter({ hasText: 'Handle drift' }).first()).toBeVisible();
  await expect(results.first()).toContainText('Site: Platform');
});
