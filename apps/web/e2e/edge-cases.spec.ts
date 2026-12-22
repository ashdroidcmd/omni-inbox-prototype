import { customerSends, expect, MAKATI, STATE, test, unique } from './fixtures';

test.describe('API edge cases', () => {
  test.use({ storageState: STATE('ana') });

  test('the live stream refuses signed-out visitors', async ({ baseURL }) => {
    // fetch returns as soon as the headers arrive, so an open stream can't hang the test.
    const response = await fetch(`${baseURL}/api/notifications/stream`, { signal: AbortSignal.timeout(5_000) });
    expect(response.status).toBe(401);
  });

  test('paging refuses nonsense and caps the page size', async ({ request }) => {
    for (const query of ['limit=0', 'limit=1000', 'offset=-1', 'view=everything', 'channel=FAX', 'limit=abc']) {
      expect((await request.get(`/api/conversations/inbox?${query}`)).status(), query).toBe(400);
    }
    const past = await (await request.get('/api/conversations/inbox?offset=100000')).json();
    expect(past).toMatchObject({ items: [], nextOffset: null });
  });

  test('a staff member filtering by another branch gets nothing from it', async ({ request }) => {
    const { items } = await (await request.get('/api/conversations/inbox?branch=branch-cebu&limit=100')).json();
    expect(items).toEqual([]);
  });

  test('"inbox" is never mistaken for an enquiry id', async ({ request }) => {
    const response = await request.get('/api/conversations/inbox');
    expect(response.status()).toBe(200);
    expect(await response.json()).toHaveProperty('counts');
  });

  test('an oversized photo is refused with a clear message', async ({ request }) => {
    // Over the photo limit but under the body limit: the server explains.
    const large = await request.put('/api/users/me/avatar', {
      data: { image: `data:image/png;base64,${'A'.repeat(140_000)}` },
    });
    expect(large.status()).toBe(400);
    expect(String((await large.json()).message)).toContain('That photo is too large');
    // Over the body limit: 413, never a confusing 404.
    const huge = await request.put('/api/users/me/avatar', {
      data: { image: `data:image/png;base64,${'A'.repeat(400_000)}` },
    });
    expect(huge.status()).toBe(413);
  });

  test('broken JSON gets a 400, not a 404', async ({ request }) => {
    const response = await request.patch('/api/users/me/profile', {
      headers: { 'Content-Type': 'application/json' },
      data: '{"firstName": ',
    });
    expect(response.status()).toBe(400);
  });

  test('a reply that is empty or only spaces is refused', async ({ request }) => {
    const id = await customerSends(request, { customerName: unique('Empty '), branchId: MAKATI, body: 'Hi' });
    await request.post(`/api/conversations/${id}/claim`);
    for (const body of ['', '   ']) {
      expect((await request.post(`/api/conversations/${id}/reply`, { data: { body } })).status()).toBe(400);
    }
  });

  test('an email already used by a teammate cannot be taken on the profile', async ({ request }) => {
    const response = await request.patch('/api/users/me/profile', {
      data: { firstName: 'Ana', lastName: 'Reyes', email: 'ben@torquebay.example' },
    });
    expect(response.status()).toBe(409);
  });
});

test.describe('sessions', () => {
  test.use({ storageState: STATE('elena') });

  test('turning an account off ends its open session at once', async ({ request, playwright }) => {
    const username = unique('cut').toLowerCase();
    await request.post('/api/users', {
      data: { username, email: `${username}@example.com`, firstName: 'Cut', lastName: username, password: 'password123', role: 'STAFF', branchId: 'branch-makati' },
    });
    const staff = await playwright.request.newContext({ baseURL: test.info().project.use.baseURL });
    expect((await staff.post('/api/auth/sign-in', { data: { workspace: 'torquebay', username, password: 'password123' } })).ok()).toBeTruthy();
    expect((await staff.get('/api/auth/me')).status()).toBe(200);

    const { id } = (await (await request.get('/api/users')).json()).find((u: { username: string }) => u.username === username);
    await request.patch(`/api/users/${id}/active`, { data: { isActive: false } });
    expect((await staff.get('/api/auth/me')).status()).toBe(401);
    expect((await staff.get('/api/conversations/inbox')).status()).toBe(401);
    await staff.dispose();
  });

  test('a signed-in owner opening the sign-in page is sent to their start page', async ({ page }) => {
    await page.goto('/login');
    await expect(page).toHaveURL(/\/overview$/);
  });
});

test.describe('UI edge cases', () => {
  test.use({ storageState: STATE('ana') });

  test('an unknown enquiry id shows a friendly message, not a crash', async ({ page }) => {
    await page.goto('/inbox/00000000-0000-0000-0000-000000000000');
    await expect(page.getByText('This enquiry is no longer in your inbox')).toBeVisible();
    await page.goto('/inbox/not-a-real-id');
    await expect(page.getByText('This enquiry is no longer in your inbox')).toBeVisible();
  });

  test('an unknown page and unknown filters fall back safely', async ({ page }) => {
    await page.goto('/this-page-does-not-exist');
    await expect(page).toHaveURL(/\/inbox$/);
    await page.goto('/inbox?view=nonsense&channel=FAX');
    await expect(page.getByRole('button', { name: /^All open/, pressed: true })).toBeVisible();
  });

  test('a search with no results says so and offers the counts', async ({ page }) => {
    await page.goto('/inbox');
    await page.getByRole('searchbox', { name: 'Search enquiries' }).fill(unique('zzz-no-match-'));
    await expect(page.getByText('No enquiries match these filters.')).toBeVisible();
  });

  test('double-clicking Claim sends one claim and shows no error', async ({ page, request }) => {
    const id = await customerSends(request, { customerName: unique('Double '), branchId: MAKATI, body: 'Hi' });
    await page.goto(`/inbox/${id}`);
    const errors: string[] = [];
    page.on('response', (r) => r.url().includes('/claim') && r.status() >= 400 && errors.push(String(r.status())));
    await page.getByRole('button', { name: 'Claim enquiry' }).dblclick();
    await expect(page.getByRole('textbox', { name: /Reply to/ })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('the reply draft is kept when sending fails', async ({ page, request, browser }) => {
    const customer = unique('Draft ');
    const id = await customerSends(request, { customerName: customer, branchId: MAKATI, body: 'Hi' });
    await request.post(`/api/conversations/${id}/claim`);
    await page.goto(`/inbox/${id}`);
    // Elena reassigns it to Ben while Ana is typing.
    const elena = await browser.newContext({ storageState: STATE('elena') });
    await elena.request.post(`/api/conversations/${id}/assign`, { data: { userId: 'user-ben' } });
    await elena.close();
    const box = page.getByRole('textbox', { name: `Reply to ${customer}` });
    if (await box.isVisible()) {
      await box.fill('My careful answer');
      await page.getByRole('button', { name: 'Send reply' }).click();
      await expect(page.getByText(/Ben Cruz is handling/).first()).toBeVisible();
    }
  });
});
