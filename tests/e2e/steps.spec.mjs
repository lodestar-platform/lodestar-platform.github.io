// The step-through diagram (src/components/DiagramSteps.astro) on How a change ships.
import { expect, test } from '@playwright/test';

const PAGE = '/build/how-a-change-ships/';
const M = 8;

test('steps respond to the keyboard and show captions', async ({ page }) => {
  await page.goto(PAGE);
  const figure = page.locator('figure.diagram-steps');
  const previous = figure.getByRole('button', { name: 'Previous' });
  const play = figure.getByRole('button', { name: 'Play' });
  const next = figure.getByRole('button', { name: 'Next' });
  await expect(previous).toBeDisabled();
  await previous.evaluate((el) => el.closest('figure').focus());
  for (const button of [play, next]) {
    await page.keyboard.press('Tab');
    await expect(button).toBeFocused();
  }
  await expect(figure.locator('[aria-live="polite"]')).toHaveText('');
  await page.keyboard.press('Enter');
  await expect(figure.locator('[aria-live="polite"]')).toHaveText(/^Step 2 of 8: /);
  await expect(figure.locator('li.step:visible')).toHaveCount(1);
  await expect(previous).toBeEnabled();
});

test('step playback stops at the end', async ({ page }) => {
  await page.goto(PAGE);
  const figure = page.locator('figure.diagram-steps');
  await figure.getByRole('button', { name: 'Play' }).click();
  await expect(figure.getByRole('button', { name: 'Pause' })).toBeVisible();
  await expect(figure.locator('[aria-live="polite"]')).toHaveText(new RegExp(`^Step ${M} of ${M}: `), { timeout: 30000 });
  await expect(figure.getByRole('button', { name: 'Play' })).toBeVisible();
  await expect(figure.getByRole('button', { name: 'Next' })).toBeDisabled();
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('steps all show under reduced motion', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('figure.diagram-steps li.step:visible')).toHaveCount(M);
    await expect(page.locator('figure.diagram-steps button')).toHaveCount(0);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('steps all show without JavaScript', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('figure.diagram-steps li.step:visible')).toHaveCount(M);
  });
});

test('step ids are unique and step labels are 13px or more', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(PAGE);
  const ids = await page.evaluate(() => [...document.querySelectorAll('[id]')].map((el) => el.id));
  expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  const sizes = await page.locator('figure.diagram-steps li.step svg').first().evaluate((svg) => {
    const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
    return [...svg.querySelectorAll('text')].map((t) => Number(t.getAttribute('font-size').replace('px', '')) * scale);
  });
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(13);
});

test('each step SVG is a group with a name, so its links stay reachable', async ({ page }) => {
  await page.goto(PAGE);
  const svgs = page.locator('figure.diagram-steps li.step > svg');
  await expect(svgs).toHaveCount(M);
  for (let i = 0; i < M; i++) {
    await expect(svgs.nth(i)).toHaveAttribute('role', 'group');
    await expect(svgs.nth(i)).toHaveAttribute('aria-label', /\S/);
  }
});
