import { expect, PASSWORD, STATE, test, unique } from './fixtures';

test.use({ storageState: STATE('elena') });

async function openAddUser(page: import('@playwright/test').Page) {
  await page.goto('/users');
  await page.getByRole('button', { name: 'Add user' }).click();
  return page.getByRole('dialog', { name: 'Add a user' });
}

test('an owner adds a staff member who can then sign in with only staff access', async ({ page, browser }) => {
  const username = unique('staff').toLowerCase();
  const form = await openAddUser(page);
  await form.getByLabel('First name').fill('Test');
  await form.getByLabel('Last name').fill('Person');
  await form.getByLabel('Username').fill(username);
  await form.getByLabel('Email').fill(`${username}@example.com`);
  await form.getByLabel('Temporary password').fill('password123');

  // Staff need a branch before the form can be sent.
  await expect(form.getByRole('button', { name: 'Add user' })).toBeDisabled();
  await form.getByRole('combobox', { name: 'Branch' }).click();
  await page.getByRole('option', { name: 'Cebu' }).click();
  await form.getByRole('button', { name: 'Add user' }).click();

  await expect(form).toBeHidden();
  const row = page.getByRole('row', { name: new RegExp(username) });
  await expect(row).toContainText('Staff');
  await expect(row).toContainText('Cebu');

  const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const newPage = await context.newPage();
  await newPage.goto('/login');
  await newPage.getByLabel('Workspace').fill('torquebay');
  await newPage.getByLabel('Username').fill(username);
  await newPage.getByLabel('Password').fill('password123');
  await newPage.getByRole('button', { name: 'Sign in' }).click();
  await expect(newPage).toHaveURL(/\/inbox$/);
  await expect(newPage.getByRole('navigation').first().getByRole('link', { name: 'Users' })).toHaveCount(0);
  await context.close();
});

test('an owner can add another owner, who needs no branch', async ({ page }) => {
  const username = unique('owner').toLowerCase();
  const form = await openAddUser(page);
  await form.getByLabel('First name').fill('Second');
  await form.getByLabel('Last name').fill('Owner');
  await form.getByLabel('Username').fill(username);
  await form.getByLabel('Email').fill(`${username}@example.com`);
  await form.getByLabel('Temporary password').fill('password123');
  await form.getByRole('combobox', { name: 'Role' }).click();
  await page.getByRole('option', { name: /^Owner/ }).click();
  await expect(form.getByRole('combobox', { name: 'Branch' })).toHaveCount(0);
  await form.getByRole('button', { name: 'Add user' }).click();
  await expect(page.getByRole('row', { name: new RegExp(username) })).toContainText('All branches');
});

test('a taken username shows the server message and keeps the form open', async ({ page }) => {
  const form = await openAddUser(page);
  await form.getByLabel('First name').fill('Dup');
  await form.getByLabel('Last name').fill('Licate');
  await form.getByLabel('Username').fill('ana');
  await form.getByLabel('Email').fill(`${unique('dup')}@example.com`);
  await form.getByLabel('Temporary password').fill('password123');
  await form.getByRole('combobox', { name: 'Branch' }).click();
  await page.getByRole('option', { name: 'Makati' }).click();
  await form.getByRole('button', { name: 'Add user' }).click();
  await expect(form.getByRole('alert')).toHaveText('That username or email is already used in this workspace.');
  await expect(form).toBeVisible();
});

test('the browser blocks a short password and a bad username before sending', async ({ page }) => {
  let posts = 0;
  page.on('request', (r) => r.method() === 'POST' && r.url().endsWith('/api/users') && posts++);
  const form = await openAddUser(page);
  await form.getByLabel('First name').fill('A');
  await form.getByLabel('Last name').fill('B');
  await form.getByLabel('Username').fill('has spaces!');
  await form.getByLabel('Email').fill('ab@example.com');
  await form.getByLabel('Temporary password').fill('short');
  await form.getByRole('combobox', { name: 'Branch' }).click();
  await page.getByRole('option', { name: 'Makati' }).click();
  await form.getByRole('button', { name: 'Add user' }).click();
  expect(posts).toBe(0);
});

test('turning an account off stops that person signing in, and the owner cannot turn themself off', async ({ page, request }) => {
  const username = unique('off').toLowerCase();
  const created = await request.post('/api/users', {
    data: { username, email: `${username}@example.com`, firstName: 'Turned', lastName: username, password: 'password123', role: 'STAFF', branchId: 'branch-davao' },
  });
  expect(created.status()).toBe(201);

  await page.goto('/users');
  await expect(page.getByRole('switch', { name: 'Elena Navarro can sign in' })).toBeDisabled();
  const toggle = page.getByRole('switch', { name: `Turned ${username} can sign in` });
  await toggle.click();
  await expect(toggle).not.toBeChecked();

  const signIn = await request.post('/api/auth/sign-in', {
    data: { workspace: 'torquebay', username, password: 'password123' },
    headers: { cookie: '' },
  });
  expect(signIn.status()).toBe(403);
  // Signing back in as Elena keeps the saved session usable for later tests.
  await request.post('/api/auth/sign-in', { data: { workspace: 'torquebay', username: 'elena', password: PASSWORD } });
});
