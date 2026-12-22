import { customerSends, expect, MAKATI, resetDemo, STATE, test, unique } from './fixtures';

test.use({ storageState: STATE('ana') });
test.beforeEach(async ({ request }) => resetDemo(request));

test('the inbox loads 25 at a time and fetches more on scroll, without repeats', async ({ page, request }) => {
  const batch = unique('Batch');
  for (let i = 0; i < 30; i++) {
    await customerSends(request, { customerName: `${batch} ${String(i).padStart(2, '0')}`, branchId: MAKATI, body: `Question ${i}` });
  }
  const { counts } = await (await request.get('/api/conversations/inbox?view=open&limit=1')).json();
  const total = counts.open as number;
  expect(total).toBeGreaterThan(30);

  await page.goto('/inbox');
  const list = page.getByRole('region', { name: 'Enquiries' });
  await expect(list.getByText(`Showing 25 of ${total}`)).toBeVisible();
  await expect(list.getByRole('link')).toHaveCount(25);

  // Scrolling to the end loads the rest.
  await list.getByText(/^Showing/).scrollIntoViewIfNeeded();
  await expect(list.getByText(`Showing ${total} of ${total}`)).toBeVisible();
  await expect(list.getByRole('button', { name: 'Load more' })).toHaveCount(0);
  const hrefs = await list.getByRole('link').evaluateAll((links) => links.map((a) => a.getAttribute('href')));
  expect(new Set(hrefs).size, 'an enquiry appears twice').toBe(hrefs.length);
});

test('search runs on the server and finds older messages, not only the last one', async ({ page, request }) => {
  const customer = unique('Searchable ');
  const word = unique('needle');
  await customerSends(request, { customerName: customer, branchId: MAKATI, body: `My ${word} is broken`, customerHandle: `${customer}@example.com`, channel: 'EMAIL' });
  // A later message, so the search word is no longer the last one.
  await customerSends(request, { customerName: customer, branchId: MAKATI, body: 'Any update?', customerHandle: `${customer}@example.com`, channel: 'EMAIL' });

  await page.goto('/inbox');
  await page.getByRole('searchbox', { name: 'Search enquiries' }).fill(word);
  const list = page.getByRole('region', { name: 'Enquiries' });
  await expect(list.getByRole('link')).toHaveCount(1);
  await expect(list.getByRole('link')).toContainText(customer);
  await expect(page.getByRole('button', { name: /^All open 1$/ })).toBeVisible();
});

test('search treats % and _ as plain characters', async ({ request }) => {
  await customerSends(request, { customerName: unique('Plain '), branchId: MAKATI, body: 'Nothing special' });
  for (const search of ['%', '_']) {
    const response = await request.get(`/api/conversations/inbox?search=${encodeURIComponent(search)}`);
    const { items } = await response.json();
    for (const item of items) {
      const text = `${item.customerName} ${item.customerHandle} ${item.lastMessage?.body ?? ''}`;
      expect(text, `"${search}" matched everything like a wildcard`).toContain(search);
    }
  }
});

test('changes appear on a teammate’s screen at once, without waiting for a refresh', async ({ page, browser, request }) => {
  const customer = unique('Live ');
  const id = await customerSends(request, { customerName: customer, branchId: MAKATI, body: 'Hello?' });
  await page.goto(`/inbox/${id}`);
  await expect(page.getByRole('button', { name: 'Claim enquiry' })).toBeVisible();
  await page.getByRole('button', { name: /^Notifications/ }).click();
  await expect(page.getByText(/^Live ·/)).toBeVisible();
  await page.keyboard.press('Escape');

  const ben = await browser.newContext({ storageState: STATE('ben') });
  await ben.request.post(`/api/conversations/${id}/claim`);
  // Polling is every 30 seconds, so seeing it within 3 means it came over SSE.
  await expect(page.getByText('Ben Cruz is handling this. Only they can reply.')).toBeVisible({ timeout: 3_000 });

  await ben.request.post(`/api/conversations/${id}/reply`, { data: { body: 'Ben here, on it.' } });
  await expect(page.getByTestId('message').last()).toContainText('Ben here, on it.', { timeout: 3_000 });
  await ben.close();
});

test('a new enquiry appears in an open inbox list at once', async ({ page, request }) => {
  await page.goto('/inbox');
  await page.getByRole('button', { name: /^Notifications/ }).click();
  await expect(page.getByText(/^Live ·/)).toBeVisible();
  await page.keyboard.press('Escape');
  const customer = unique('Arrives ');
  await customerSends(request, { customerName: customer, branchId: MAKATI, body: 'New here' });
  await expect(page.getByRole('region', { name: 'Enquiries' }).getByRole('link', { name: new RegExp(customer) })).toBeVisible({ timeout: 3_000 });
});
