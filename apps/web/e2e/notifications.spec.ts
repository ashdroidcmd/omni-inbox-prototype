import { customerSends, expect, MAKATI, CEBU, resetDemo, STATE, test, unique } from './fixtures';

test.use({ storageState: STATE('ana') });
test.beforeEach(async ({ request }) => resetDemo(request));

test('a new customer message reaches the right people live, and only them', async ({ page, browser, request }) => {
  const carla = await browser.newContext({ storageState: STATE('carla') });
  const carlaPage = await carla.newPage();
  await Promise.all([page.goto('/inbox'), carlaPage.goto('/inbox')]);

  // Wait until both streams are connected.
  for (const p of [page, carlaPage]) {
    await p.getByRole('button', { name: /^Notifications/ }).click();
    await expect(p.getByText(/^Live ·/)).toBeVisible();
    await p.keyboard.press('Escape');
  }

  const customer = unique('Ping ');
  const id = await customerSends(request, { customerName: customer, branchId: MAKATI, body: 'Are you open?' });

  await expect(page.getByTestId('unread-count')).toHaveText('1');
  await expect(page.getByText(`New message from ${customer}`).first()).toBeVisible(); // the toast

  // Carla works in Cebu, so she must not hear about a Makati enquiry.
  await carlaPage.waitForTimeout(1_000);
  await expect(carlaPage.getByTestId('unread-count')).toHaveCount(0);

  await page.getByRole('button', { name: /Notifications, 1 unread/ }).click();
  await page.getByRole('link', { name: new RegExp(`New message from ${customer}`) }).click();
  await expect(page).toHaveURL(new RegExp(`/inbox/${id}`));
  await expect(page.getByTestId('unread-count')).toHaveCount(0);

  // Unsorted goes to everyone, Carla included.
  await customerSends(request, { customerName: unique('Nobranch '), body: 'Which branch is nearest?' });
  await expect(carlaPage.getByTestId('unread-count')).toHaveText('1');
  await carla.close();
});

test('the person an owner assigns is told', async ({ page, browser }) => {
  await page.goto('/inbox');
  await page.getByRole('button', { name: /^Notifications/ }).click();
  await expect(page.getByText(/^Live ·/)).toBeVisible();
  await page.keyboard.press('Escape');

  const elena = await browser.newContext({ storageState: STATE('elena') });
  const customer = unique('Assign ');
  const id = await customerSends(elena.request, { customerName: customer, branchId: CEBU, body: 'Brakes' });
  const response = await elena.request.post(`/api/conversations/${id}/assign`, { data: { userId: 'user-ana' } });
  expect(response.ok()).toBeTruthy();
  await expect(page.getByText(`Elena Navarro assigned you ${customer}`).first()).toBeVisible();
  await elena.close();
});

test('the person whose enquiry is taken over while away is told', async ({ page, browser, request }) => {
  await page.goto('/inbox');
  await page.getByRole('button', { name: /^Notifications/ }).click();
  await expect(page.getByText(/^Live ·/)).toBeVisible();
  await page.keyboard.press('Escape');

  const customer = unique('Cover ');
  const id = await customerSends(request, { customerName: customer, branchId: MAKATI, body: 'Is my car ready?' });
  await request.post(`/api/conversations/${id}/claim`);
  await request.patch('/api/users/me/away', { data: { isAway: true } });

  const ben = await browser.newContext({ storageState: STATE('ben') });
  expect((await ben.request.post(`/api/conversations/${id}/take-over`)).ok()).toBeTruthy();
  await expect(page.getByText(`Ben Cruz took over ${customer}`).first()).toBeVisible();
  await ben.close();
  await request.patch('/api/users/me/away', { data: { isAway: false } });
});
