import { expect, STATE, test } from './fixtures';

test.describe('staff', () => {
  test.use({ storageState: STATE('ana') });

  test('see Overview, Inbox and Simulator, but not Users or Connections', async ({ page }) => {
    await page.goto('/inbox');
    const nav = page.getByRole('navigation').first();
    for (const name of ['Overview', 'Inbox', 'Simulator']) {
      await expect(nav.getByRole('link', { name })).toBeVisible();
    }
    for (const name of ['Users', 'Connections']) {
      await expect(nav.getByRole('link', { name })).toHaveCount(0);
    }
  });

  test('are sent to the inbox when they open an owner page directly', async ({ page }) => {
    for (const path of ['/users', '/connections']) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/inbox$/);
    }
  });

  test('get a 403 from owner-only API routes', async ({ request }) => {
    expect((await request.get('/api/users')).status()).toBe(403);
    const create = await request.post('/api/users', {
      data: { username: 'sneaky', email: 'x@example.com', firstName: 'X', lastName: 'Y', password: 'password1', role: 'OWNER' },
    });
    expect(create.status()).toBe(403);
  });

  test('see only their branch and Unsorted on the overview', async ({ page }) => {
    await page.goto('/overview');
    await expect(page.getByRole('heading', { name: 'Your branch' })).toBeVisible();
    const branchTable = page.getByRole('table').first();
    await expect(branchTable.getByRole('cell', { name: 'Makati', exact: true })).toBeVisible();
    await expect(branchTable.getByRole('cell', { name: 'Unsorted', exact: true })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Cebu', exact: true })).toHaveCount(0);
    await expect(page.getByRole('row').filter({ hasText: 'Carla Lim' })).toHaveCount(0);
  });
});

test.describe('owner', () => {
  test.use({ storageState: STATE('elena') });

  test('sees every page and every branch', async ({ page }) => {
    await page.goto('/overview');
    const nav = page.getByRole('navigation').first();
    for (const name of ['Overview', 'Inbox', 'Simulator', 'Users', 'Connections']) {
      await expect(nav.getByRole('link', { name })).toBeVisible();
    }
    const branchTable = page.getByRole('table').first();
    for (const branch of ['Cebu', 'Davao', 'Makati', 'Unsorted']) {
      await expect(branchTable.getByRole('cell', { name: branch, exact: true })).toBeVisible();
    }
  });

  test('a total card opens the inbox with that filter', async ({ page }) => {
    await page.goto('/overview');
    await page.getByRole('link', { name: /Unclaimed/ }).first().click();
    await expect(page).toHaveURL(/\/inbox\?view=unclaimed/);
    await expect(page.getByRole('button', { name: 'Unclaimed', pressed: true })).toBeVisible();
  });
});
