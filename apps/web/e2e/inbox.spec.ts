import { CEBU, customerSends, expect, MAKATI, resetDemo, STATE, test, unique } from './fixtures';

test.use({ storageState: STATE('ana') });
test.beforeEach(async ({ request }) => resetDemo(request));

test('claim, reply with Ctrl+Enter, then a teammate is locked out', async ({ page, request, browser }) => {
  const customer = unique('Customer ');
  const id = await customerSends(request, { customerName: customer, branchId: MAKATI, body: 'Oil change Saturday?' });

  await page.goto('/inbox');
  await page.getByRole('link', { name: new RegExp(customer) }).click();
  await expect(page).toHaveURL(new RegExp(`/inbox/${id}`));
  await page.getByRole('button', { name: 'Claim enquiry' }).click();

  const replyBox = page.getByRole('textbox', { name: `Reply to ${customer}` });
  await expect(page.getByRole('button', { name: 'Send reply' })).toBeDisabled();
  await replyBox.fill('   ');
  await expect(page.getByRole('button', { name: 'Send reply' })).toBeDisabled();
  await replyBox.fill('Yes, 9am works.');
  await replyBox.press('Control+Enter');
  await expect(replyBox).toHaveValue('');
  await expect(page.getByTestId('message').last()).toContainText('Yes, 9am works.');
  await expect(page.getByTestId('message').last()).toContainText('Ana Reyes');

  const ben = await browser.newContext({ storageState: STATE('ben') });
  const benPage = await ben.newPage();
  await benPage.goto(`/inbox/${id}`);
  await expect(benPage.getByText('Ana Reyes is handling this. Only they can reply.')).toBeVisible();
  await expect(benPage.getByRole('textbox', { name: /Reply to/ })).toHaveCount(0);
  await ben.close();
});

test('two people claiming at once: only one wins and the other is told', async ({ page, request, browser }) => {
  const customer = unique('Race ');
  const id = await customerSends(request, { customerName: customer, branchId: MAKATI, body: 'Hello?' });
  const ben = await browser.newContext({ storageState: STATE('ben') });
  const benPage = await ben.newPage();

  await Promise.all([page.goto(`/inbox/${id}`), benPage.goto(`/inbox/${id}`)]);
  await Promise.all([
    page.getByRole('button', { name: 'Claim enquiry' }).click(),
    benPage.getByRole('button', { name: 'Claim enquiry' }).click(),
  ]);

  const anaCanReply = page.getByRole('textbox', { name: `Reply to ${customer}` });
  const benCanReply = benPage.getByRole('textbox', { name: `Reply to ${customer}` });
  await expect.poll(async () => (await anaCanReply.count()) + (await benCanReply.count())).toBe(1);
  await ben.close();
});

test('a very long message without spaces wraps instead of widening the page', async ({ page, request }) => {
  const customer = unique('Long ');
  const id = await customerSends(request, { customerName: customer, branchId: MAKATI, body: 'A'.repeat(1500) });
  await page.goto(`/inbox/${id}`);
  const bubble = page.getByTestId('message').first().locator('p').first();
  const box = (await bubble.boundingBox())!;
  expect(box.width).toBeLessThan(page.viewportSize()!.width);
});

test('customer text is shown as text, never run as HTML', async ({ page, request }) => {
  const customer = unique('<img src=x onerror=alert(1)> ');
  const id = await customerSends(request, { customerName: customer, branchId: MAKATI, body: '<script>window.hacked=1</script><b>bold?</b>' });
  page.on('dialog', () => { throw new Error('a dialog opened: HTML was run'); });
  await page.goto(`/inbox/${id}`);
  await expect(page.getByTestId('message').getByText('<script>window.hacked=1</script><b>bold?</b>')).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { hacked?: number }).hacked)).toBeUndefined();
});

test("another branch's enquiry cannot be opened by URL", async ({ page, request }) => {
  const id = await customerSends(request, { customerName: unique('Cebu '), branchId: CEBU, body: 'hi' });
  await page.goto(`/inbox/${id}`);
  await expect(page.getByText('This enquiry is no longer in your inbox')).toBeVisible();
});

test('the simulator offers Viber and Telegram and their messages arrive', async ({ page }) => {
  await page.goto('/simulator');
  for (const channel of ['Viber', 'Telegram']) {
    const customer = unique(`${channel} fan `);
    // The button's name includes its icon's label too, such as "Viber Viber".
    await page.getByRole('button', { name: new RegExp(`^${channel}`) }).click();
    await page.getByLabel('Customer name').fill(customer);
    await page.getByLabel(channel === 'Viber' ? 'Phone number' : 'Telegram username').fill(unique('h'));
    await page.getByLabel('Message').fill(`Hi via ${channel}`);
    await page.getByRole('button', { name: 'Send as customer' }).click();
    await expect(page.getByText('Message delivered to the inbox.').first()).toBeVisible();
    await page.goto('/inbox');
    await expect(page.getByRole('link', { name: new RegExp(customer) })).toBeVisible();
    await page.goto('/simulator');
  }
});
