import { expect, STATE, test } from './fixtures';

test.use({ storageState: STATE('elena') });

test('shows every channel, including Viber and Telegram, with the mockup notice', async ({ page }) => {
  await page.goto('/connections');
  await expect(page.getByText('Prototype mockup.')).toBeVisible();
  for (const channel of ['WhatsApp', 'Viber', 'Telegram', 'Facebook Messenger', 'Instagram', 'Email', 'Website']) {
    await expect(page.getByRole('region', { name: channel })).toBeVisible();
  }
  await expect(page.getByText('Permission expired.')).toBeVisible();
});

test('connect, route to a branch, survive a reload, then disconnect and reset', async ({ page }) => {
  await page.goto('/connections');
  const telegram = page.getByRole('region', { name: 'Telegram' });
  await telegram.getByRole('button', { name: /Connect/ }).click();

  const sheet = page.getByRole('dialog', { name: 'Connect an account' });
  await expect(sheet.getByRole('button', { name: 'Connect with Telegram' })).toBeDisabled();
  await sheet.getByLabel('Bot username').fill('@torquebay_cebu_bot');
  await sheet.getByRole('combobox').click();
  await page.getByRole('option', { name: 'Cebu' }).click();
  await sheet.getByRole('button', { name: 'Connect with Telegram' }).click();
  await expect(sheet.getByRole('button', { name: /Waiting for Telegram/ })).toBeDisabled();
  await expect(sheet).toBeHidden();

  await expect(page.getByText('@torquebay_cebu_bot', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('@torquebay_cebu_bot', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Disconnect @torquebay_cebu_bot' }).click();
  await expect(page.getByText('@torquebay_cebu_bot', { exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Reconnect' }).click();
  await expect(page.getByText('Permission expired.')).toHaveCount(0);
  await page.getByRole('button', { name: 'Reset demo accounts' }).click();
  await expect(page.getByText('Permission expired.')).toBeVisible();
});

test('an account name that looks like HTML is shown as text', async ({ page }) => {
  await page.goto('/connections');
  const viber = page.getByRole('region', { name: 'Viber' });
  await viber.getByRole('button', { name: /Connect/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Connect an account' });
  await sheet.getByLabel('Business chat name or number').fill('<b>bold</b>');
  await sheet.getByRole('button', { name: 'Connect with Viber' }).click();
  await expect(page.getByText('<b>bold</b>', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Reset demo accounts' }).click();
});
