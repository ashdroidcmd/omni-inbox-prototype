import { expect, hasHorizontalOverflow, STATE, test } from './fixtures';

test.use({ storageState: STATE('elena') });

test('dark mode switches, survives a reload and is set before the first paint', async ({ page }) => {
  await page.goto('/overview');
  const html = page.locator('html');
  await expect(html).not.toHaveClass(/dark/);

  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(html).toHaveClass(/dark/);
  const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(background).not.toBe('rgb(255, 255, 255)');

  // The inline script in index.html must add the class before React starts.
  await page.reload({ waitUntil: 'commit' });
  await page.waitForSelector('html.dark', { state: 'attached', timeout: 2_000 });

  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await expect(html).not.toHaveClass(/dark/);
});

test('the sidebar collapses to icons, keeps its labels for screen readers, and remembers', async ({ page }) => {
  await page.goto('/overview');
  const sidebar = page.getByRole('complementary');
  const wide = (await sidebar.boundingBox())!.width;

  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toHaveAttribute('aria-expanded', 'false');
  await expect.poll(async () => (await sidebar.boundingBox())!.width).toBeLessThan(wide);
  await expect(sidebar.getByRole('link', { name: 'Inbox' })).toBeVisible();
  await expect(sidebar.getByText('Inbox', { exact: true })).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
  await page.getByRole('button', { name: 'Expand sidebar' }).click();
  await expect(sidebar.getByText('Inbox', { exact: true })).toBeVisible();
});

const PAGES = ['/overview', '/inbox', '/simulator', '/users', '/connections', '/profile'];

for (const width of [375, 768, 1024, 1440]) {
  test(`no page scrolls sideways at ${width}px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of PAGES) {
      await page.goto(path);
      // Wait until the page has drawn its real content, not a loading message.
      await page.waitForFunction(() => {
        const main = document.querySelector('main');
        return main && main.childElementCount > 0 && !/Loading/.test(main.innerText);
      });
      expect(await hasHorizontalOverflow(page), `${path} overflows at ${width}px`).toBe(false);
    }
  });
}

test('the inbox channel filter fits its column for the owner', async ({ page }) => {
  await page.goto('/inbox');
  const filters = page.getByRole('group', { name: 'Filter by channel' });
  await expect(filters).toBeVisible();
  const overflow = await filters.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow, 'channel filter buttons overflow their row').toBeLessThanOrEqual(1);
  // Every channel button must be fully on screen and clickable.
  for (const button of await filters.getByRole('button').all()) {
    await expect(button).toBeInViewport({ ratio: 1 });
  }
});

test('mobile shows the bottom navigation and hides the sidebar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/overview');
  await expect(page.getByRole('complementary')).toBeHidden();
  const bottomNav = page.getByRole('navigation').last();
  await bottomNav.getByRole('link', { name: 'Inbox' }).click();
  await expect(page).toHaveURL(/\/inbox/);
});
