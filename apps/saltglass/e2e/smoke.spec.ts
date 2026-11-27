import { expect, test } from '@playwright/test';

import { assertNoHorizontalScroll, openApp, watchConsole } from '@x10/shared/e2e';

test('smoke: loads hourglass workbench, switches lenses, focuses Today runout item, adds delivery, no console errors', async ({ page }) => {
  const consoleWatch = watchConsole(page);
  await openApp(page, '/');

  await expect(page.getByRole('heading', { name: 'The Hourglass Row' })).toBeVisible();
  await expect(page.getByTestId('stage-svg')).toBeVisible();

  // Switch lens
  const lensGroup = page.getByRole('radiogroup', { name: 'Lens' });
  await lensGroup.getByRole('radio', { name: 'Runout' }).click();
  await expect(lensGroup.getByRole('radio', { name: 'Runout' })).toHaveAttribute('aria-checked', 'true');

  // Focus Today item (open sheet on phone first)
  const todayBtn = page.getByRole('button', { name: /^Today\s+\d+/ });
  if (await todayBtn.isVisible()) await todayBtn.click();
  await page.getByRole('button', { name: /North Ridge Barn runs out at H11/i }).first().click();

  await assertNoHorizontalScroll(page);

  // Create a record on Barn (add delivery) and see it listed
  await openApp(page, '/barn');
  await page.getByLabel('Tonnes').fill('42');
  await page.getByRole('button', { name: 'Add delivery' }).click();
  await expect(page.getByText('42 t')).toBeVisible();

  await assertNoHorizontalScroll(page);
  consoleWatch.assertClean();
});

test('AC4: Callout Board requires 30-char reason for softer standby override on mutual-aid depot', async ({ page }) => {
  await openApp(page, '/callouts');
  await expect(page.getByRole('heading', { name: 'Callout Board' })).toBeVisible();

  await page.getByLabel('Depot', { exact: true }).selectOption({ label: 'North Ridge Barn (model: Mutual aid)' });
  await page.getByLabel('Chosen level').selectOption('standby');
  await page.getByLabel(/Override reason/i).fill('Too short reason');
  await page.getByRole('button', { name: 'Record callout' }).click();
  await expect(page.getByText(/at least 30 characters/i)).toBeVisible();

  await page
    .getByLabel(/Override reason/i)
    .fill('Confirmed 30-tonne emergency salt transfer from East County depot arriving at storm hour eight.');
  await page.getByRole('button', { name: 'Record callout' }).click();
  await expect(page.getByText(/Confirmed 30-tonne emergency salt transfer/)).toBeVisible();
});

test('AC5: Hourglass neck width and burn t/h agree with the List view', async ({ page }) => {
  await openApp(page, '/?nowebgl');
  await expect(page.getByTestId('stage-svg')).toBeVisible();

  const firstGlass = page.locator('[data-testid="stage-svg"] [data-depot-id]').first();
  const depotId = await firstGlass.getAttribute('data-depot-id');
  const stageBurn = await firstGlass.getAttribute('data-burn-tph');
  const neckWidth = Number(await firstGlass.getAttribute('data-neck-width'));
  expect(depotId).toBeTruthy();
  expect(neckWidth).toBeGreaterThan(10);

  await page.getByRole('radio', { name: 'List' }).click();
  const listRow = page.getByTestId(`list-depot-${depotId}`);
  await expect(listRow).toBeVisible();
  expect(await listRow.getAttribute('data-burn-tph')).toBe(stageBurn);
});
