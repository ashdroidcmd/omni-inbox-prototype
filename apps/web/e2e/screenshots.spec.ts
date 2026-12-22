import type { APIRequestContext, Browser, Page } from '@playwright/test';
import { customerSends, expect, MAKATI, resetDemo, STATE, test } from './fixtures';

/**
 * Not a test: takes the README screenshots from the fictional demo data.
 * Run with `pnpm screenshots` in apps/web. Pictures go to docs/screenshots.
 */
const OUT = '../../docs/screenshots';
const TEAM: Record<string, { jobTitle: string; colors: [string, string] }> = {
  elena: { jobTitle: 'Owner', colors: ['#0f766e', '#22d3ee'] },
  ana: { jobTitle: 'Service advisor', colors: ['#7c3aed', '#f472b6'] },
  ben: { jobTitle: 'Senior mechanic', colors: ['#ea580c', '#facc15'] },
  carla: { jobTitle: 'Branch coordinator', colors: ['#2563eb', '#34d399'] },
};

test.describe.configure({ mode: 'serial' });
test.setTimeout(120_000);

async function open(browser: Browser, username: string, width = 1440, height = 900) {
  const context = await browser.newContext({
    storageState: STATE(username),
    viewport: { width, height },
    colorScheme: 'light',
  });
  const page = await context.newPage();
  return { context, page };
}

/** Hides passing toasts, so each picture shows the page itself. */
async function shot(page: Page, name: string, keepToasts = false) {
  if (!keepToasts) await page.addStyleTag({ content: '[data-sonner-toaster]{display:none!important}' });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${name}.png` });
}

/** Draws an abstract picture in the browser: a stand-in photo, no real faces. */
async function setPhoto(page: Page, request: APIRequestContext, initials: string, colors: [string, string]) {
  const image = await page.evaluate(
    ([text, from, to]) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 256;
      const context = canvas.getContext('2d')!;
      const gradient = context.createLinearGradient(0, 0, 256, 256);
      gradient.addColorStop(0, from);
      gradient.addColorStop(1, to);
      context.fillStyle = gradient;
      context.fillRect(0, 0, 256, 256);
      context.fillStyle = 'rgba(255,255,255,0.18)';
      context.beginPath();
      context.arc(200, 60, 90, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#fff';
      context.font = '600 96px system-ui, sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(text, 128, 136);
      return canvas.toDataURL('image/jpeg', 0.9);
    },
    [initials, ...colors] as const,
  );
  expect((await request.put('/api/users/me/avatar', { data: { image } })).ok()).toBeTruthy();
}

test('README screenshots', async ({ browser }) => {
  // 1. Fresh demo data, and a title and photo for each of the four people shown.
  for (const [username, { jobTitle, colors }] of Object.entries(TEAM)) {
    const { context, page } = await open(browser, username);
    if (username === 'elena') await resetDemo(context.request);
    const me = await (await context.request.get('/api/auth/me')).json();
    await context.request.patch('/api/users/me/profile', {
      data: {
        firstName: me.profile.firstName,
        lastName: me.profile.lastName,
        email: me.email,
        jobTitle,
        phone: '+63 917 555 0100',
      },
    });
    if (username === 'ana') await context.request.patch('/api/users/me/away', { data: { isAway: false } });
    await page.goto('/login');
    await setPhoto(page, context.request, `${me.profile.firstName[0]}${me.profile.lastName[0]}`, colors);
    await context.close();
  }

  // Accounts made by earlier test runs would show in the team tables, so turn them off.
  {
    const { context } = await open(browser, 'elena');
    const users: { id: string; isActive: boolean }[] = await (await context.request.get('/api/users')).json();
    for (const user of users.filter((u) => u.isActive && !u.id.startsWith('user-'))) {
      await context.request.patch(`/api/users/${user.id}/active`, { data: { isActive: false } });
    }
    await context.close();
  }

  // 2. Sign-in page.
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto('/login');
    await page.getByRole('button', { name: /Elena Navarro/ }).click();
    await shot(page, '01-sign-in');
    await context.close();
  }

  // 3. A customer writes on WhatsApp; Ana claims and replies.
  const ana = await open(browser, 'ana');
  const id = await customerSends(ana.context.request, {
    customerName: 'Miguel Santos',
    customerHandle: '+63 917 555 0142',
    channel: 'WHATSAPP',
    branchId: MAKATI,
    body: "Hi! My Fortuner's aircon is blowing warm air since yesterday. Can you check it this week?",
  });
  await ana.context.request.post(`/api/conversations/${id}/claim`);
  await ana.context.request.post(`/api/conversations/${id}/reply`, {
    data: {
      body: "Hi Miguel, this is Ana from TorqueBay Makati. We can do an aircon check on Thursday at 10am. Shall I book it?",
    },
  });
  await customerSends(ana.context.request, {
    customerName: 'Miguel Santos',
    customerHandle: '+63 917 555 0142',
    channel: 'WHATSAPP',
    body: 'Thursday 10am works. Thank you!',
  });
  await ana.context.request.post(`/api/conversations/${id}/notes`, {
    data: { body: 'Regular customer. Offer the free refrigerant top-up.' },
  });
  await ana.page.goto(`/inbox/${id}`);
  await expect(ana.page.getByTestId('message')).toHaveCount(3);
  await shot(ana.page, '03-inbox-conversation');

  // 4. Ben sees the same enquiry, locked to Ana.
  {
    const ben = await open(browser, 'ben');
    await ben.page.goto(`/inbox/${id}`);
    await expect(ben.page.getByText('Ana Reyes is handling this. Only they can reply.')).toBeVisible();
    await shot(ben.page, '04-inbox-locked');
    await ben.context.close();
  }

  // 5. Live notifications: a new enquiry arrives while Ana is in the inbox.
  await ana.page.goto('/inbox');
  await ana.page.getByRole('button', { name: /^Notifications/ }).click();
  await expect(ana.page.getByText(/^Live ·/)).toBeVisible();
  await ana.page.keyboard.press('Escape');
  await customerSends(ana.context.request, {
    customerName: 'Joy Fernandez',
    customerHandle: '@joyfdz',
    channel: 'TELEGRAM',
    branchId: MAKATI,
    body: 'Do you do wheel alignment on Saturdays?',
  });
  await customerSends(ana.context.request, {
    customerName: 'Paolo Garcia',
    customerHandle: '+63 917 555 0177',
    channel: 'VIBER',
    body: 'Which branch is closest to BGC?',
  });
  await expect(ana.page.getByTestId('unread-count')).toHaveText('2');
  await ana.page.getByRole('button', { name: /^Notifications/ }).click();
  await shot(ana.page, '05-notifications');
  await ana.page.keyboard.press('Escape');

  // 6. Ana's profile.
  await ana.page.goto('/profile');
  await shot(ana.page, '09-profile');

  // 7. A staff member's overview: their branch only.
  await ana.page.goto('/overview');
  await expect(ana.page.getByRole('heading', { name: 'Your branch' })).toBeVisible();
  await shot(ana.page, '10-overview-staff');
  await ana.context.close();

  // 8. The owner's pages.
  const elena = await open(browser, 'elena');
  await elena.page.goto('/overview');
  await expect(elena.page.getByRole('heading', { name: 'Branches' })).toBeVisible();
  await shot(elena.page, '02-overview');

  await elena.page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await shot(elena.page, '11-overview-dark');
  await elena.page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await elena.page.goto('/inbox');
  await elena.page.getByRole('region', { name: 'Enquiries' }).getByRole('link').first().click();
  await shot(elena.page, '12-inbox-dark-collapsed');
  await elena.page.getByRole('button', { name: 'Expand sidebar' }).click();
  await elena.page.getByRole('button', { name: 'Switch to light mode' }).click();

  await elena.page.goto('/simulator');
  await shot(elena.page, '06-simulator');

  await elena.page.goto('/users');
  await elena.page.getByRole('button', { name: 'Add user' }).click();
  const form = elena.page.getByRole('dialog', { name: 'Add a user' });
  await form.getByLabel('First name').fill('Rosa');
  await form.getByLabel('Last name').fill('Dizon');
  await form.getByLabel('Username').fill('rosa');
  await form.getByLabel('Email').fill('rosa@torquebay.example');
  await shot(elena.page, '07-users');
  await elena.page.keyboard.press('Escape');

  await elena.page.goto('/connections');
  await elena.page.getByRole('button', { name: 'Reset demo accounts' }).click();
  await shot(elena.page, '08-connections');
  await elena.context.close();

  // 9. Phone size.
  {
    const phone = await open(browser, 'ben', 390, 844);
    await phone.page.goto(`/inbox/${id}`);
    await expect(phone.page.getByTestId('message').first()).toBeVisible();
    await shot(phone.page, '13-mobile');
    await phone.context.close();
  }
});
