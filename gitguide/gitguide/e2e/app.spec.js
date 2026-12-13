import { test, expect } from '@playwright/test';

test('home page shows categories', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Find the right Git command/ })).toBeVisible();
  await expect(page.locator('.cat-card')).toHaveCount(7);
});

test('search finds git revert for "undo pushed"', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Search Git commands').fill('undo pushed');
  await expect(page.locator('.cmd-row').first()).toContainText('git revert');
});

test('helper leads to git revert for an already-pushed commit', async ({ page }) => {
  await page.goto('/#/helper');
  await page.getByRole('button', { name: /Undo something/ }).click();
  await page.getByRole('button', { name: /My last commit/ }).click();
  await page.getByRole('button', { name: /Yes, it's on GitHub/ }).click();
  await expect(page.getByRole('heading', { name: 'Revert the commit' })).toBeVisible();
  await expect(page.locator('.code').first()).toContainText('git revert HEAD');
});

test('destructive commands show a warning', async ({ page }) => {
  await page.goto('/#/command/reset-hard');
  await expect(page.locator('.alert--destructive')).toBeVisible();
});

test('bookmarks persist after reload', async ({ page }) => {
  await page.goto('/#/command/stash');
  await page.getByRole('button', { name: 'Bookmark' }).click();
  await page.goto('/#/bookmarks');
  await page.reload();
  await expect(page.locator('.cmd-row')).toContainText('git stash');
});
