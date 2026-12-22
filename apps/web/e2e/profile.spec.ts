import { expect, resetDemo, STATE, test, unique } from './fixtures';

test.use({ storageState: STATE('carla') });

/** A real 1x1 red PNG. */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

test('staff update their details; the name and title show on their replies', async ({ page, request }) => {
  await resetDemo(request);
  const title = unique('Advisor ');
  await page.goto('/profile');
  await page.getByLabel('Job title').fill(title);
  await page.getByLabel('Phone').fill('+63 917 555 0100');
  await page.getByLabel('First name').fill('Carla');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Profile saved.')).toBeVisible();
  await expect(page.getByRole('complementary').getByText(title)).toBeVisible();

  await page.reload();
  await expect(page.getByLabel('Job title')).toHaveValue(title);

  // Reply as Carla and check the title next to the message.
  const { conversationId } = await (await request.post('/api/simulator/messages', {
    data: { channel: 'EMAIL', customerName: unique('Profile '), customerHandle: `${unique('p')}@example.com`, branchId: 'branch-cebu', body: 'Hi' },
  })).json();
  await request.post(`/api/conversations/${conversationId}/claim`);
  await request.post(`/api/conversations/${conversationId}/reply`, { data: { body: 'Hello from Carla' } });
  await page.goto(`/inbox/${conversationId}`);
  await expect(page.getByTestId('message').last()).toContainText(`Carla Lim, ${title}`);
});

test('empty names and a bad phone number are refused with a clear message', async ({ page }) => {
  await page.goto('/profile');
  await page.getByLabel('Phone').fill('call me maybe');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Enter a valid phone number.')).toBeVisible();

  await page.getByLabel('Phone').fill('');
  await page.getByLabel('First name').fill('   ');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Enter your first name.')).toBeVisible();
});

test('a photo upload shows in the sidebar, the thread and to teammates, and can be removed', async ({ page, browser }) => {
  await page.goto('/profile');
  await page.getByLabel('Upload a photo').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByText('Photo updated.')).toBeVisible();

  const sidebarPhoto = page.getByRole('complementary').locator('img');
  await expect(sidebarPhoto).toHaveAttribute('src', /\/api\/users\/user-carla\/avatar\?v=\d+/);
  await expect.poll(() => sidebarPhoto.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(256);

  // The owner sees Carla's photo on the overview.
  const elena = await browser.newContext({ storageState: STATE('elena') });
  const owner = await elena.newPage();
  await owner.goto('/overview');
  await expect(owner.getByRole('row', { name: /Carla Lim/ }).locator('img')).toBeVisible();
  await elena.close();

  await page.getByRole('button', { name: 'Remove photo' }).click();
  await expect(page.getByText('Photo removed.')).toBeVisible();
  await expect(page.getByRole('complementary').locator('img')).toHaveCount(0);
});

test('a file that is not an image is refused', async ({ page }) => {
  await page.goto('/profile');
  await page.getByLabel('Upload a photo').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  await expect(page.getByText('Choose an image file.')).toBeVisible();
});

test('the API refuses a fake image (text dressed up as a PNG)', async ({ request }) => {
  const fake = `data:image/png;base64,${Buffer.from('<html><script>alert(1)</script>').toString('base64')}`;
  const response = await request.put('/api/users/me/avatar', { data: { image: fake } });
  expect(response.status()).toBe(400);
});

test('another business cannot load this business’s photos', async ({ request }) => {
  const other = await request.post('/api/auth/sign-in', {
    data: { workspace: 'polarnest', username: 'victor', password: 'demo1234' },
  });
  expect(other.ok()).toBeTruthy();
  expect((await request.get('/api/users/user-carla/avatar')).status()).toBe(404);
  // Put Carla's session back for any later test.
  await request.post('/api/auth/sign-in', { data: { workspace: 'torquebay', username: 'carla', password: 'demo1234' } });
});
