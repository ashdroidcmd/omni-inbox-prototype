import { expect, PASSWORD, test } from './fixtures';

test.describe('signing in', () => {
  test('shows one message for a wrong password and keeps the form filled', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Workspace').fill('torquebay');
    await page.getByLabel('Username').fill('ana');
    await page.getByLabel('Password').fill('wrong-password');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('alert')).toHaveText('The workspace, username or password is wrong.');
    await expect(page.getByLabel('Username')).toHaveValue('ana');
  });

  test('requires every field before sending', async ({ page }) => {
    let signInCalls = 0;
    page.on('request', (request) => request.url().includes('/auth/sign-in') && signInCalls++);
    await page.goto('/login');
    await page.getByRole('button', { name: 'Sign in' }).click();
    expect(signInCalls).toBe(0);
    await expect(page.getByLabel('Workspace')).toBeFocused();
  });

  test('accepts the workspace and username in any case, with spaces around them', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Workspace').fill('  TorqueBay ');
    await page.getByLabel('Username').fill(' ANA ');
    await page.getByLabel('Password').fill(PASSWORD);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/inbox$/);
  });

  test('a demo account fills the form; staff land in the inbox, owners on the overview', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Elena Navarro/ }).click();
    await expect(page.getByLabel('Username')).toHaveValue('elena');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/overview$/);
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
  });

  test('signed-out visitors are sent to the sign-in page', async ({ page }) => {
    for (const path of ['/inbox', '/overview', '/users', '/profile', '/connections']) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login$/);
    }
  });
});

test.describe('signing out', () => {
  test.use({ storageState: 'e2e/.auth/ben.json' });

  test('returns to the sign-in page, and the app is closed until signing in again', async ({ page }) => {
    await page.goto('/overview');
    await page.goto('/inbox');
    await page.getByRole('complementary').getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/login$/);
  });
});
