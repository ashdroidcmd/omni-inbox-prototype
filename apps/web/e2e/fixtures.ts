import { test as base, expect, type APIRequestContext, type Page } from '@playwright/test';

export const PASSWORD = 'demo1234';
export const STATE = (username: string) => `e2e/.auth/${username}.json`;
export const MAKATI = 'branch-makati';
export const CEBU = 'branch-cebu';

/** Console messages a working page may still log, such as the browser noting a 4xx answer. */
const EXPECTED_CONSOLE = [/Failed to load resource/, /net::ERR_ABORTED/];

/**
 * Every test fails if the page throws or logs an unexpected console error,
 * so hidden React errors and crashes count as bugs.
 */
export const test = base.extend<{ pageErrors: string[] }>({
  pageErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
      page.on('console', (message) => {
        if (message.type() !== 'error') return;
        const text = message.text();
        if (!EXPECTED_CONSOLE.some((pattern) => pattern.test(text))) errors.push(`console: ${text}`);
      });
      await use(errors);
      expect(errors, 'the page logged errors').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Puts the demo conversations back for one business. */
export async function resetDemo(request: APIRequestContext) {
  const response = await request.post('/api/simulator/reset');
  expect(response.status()).toBe(204);
}

/** Sends a message as a customer, straight to the API. Returns the conversation id. */
export async function customerSends(
  request: APIRequestContext,
  message: { customerName: string; body: string; branchId?: string; channel?: string; customerHandle?: string },
) {
  const response = await request.post('/api/simulator/messages', {
    data: {
      channel: 'WHATSAPP',
      customerHandle: `+63 900 ${Math.floor(Math.random() * 1e7)}`,
      ...message,
    },
  });
  expect(response.status()).toBe(201);
  return ((await response.json()) as { conversationId: string }).conversationId;
}

/** A name that won't clash with earlier runs. */
export const unique = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

/** True when the page scrolls sideways, which usually means something overflows. */
export async function hasHorizontalOverflow(page: Page) {
  return page.evaluate(() => {
    const scrollers = [document.documentElement, ...document.querySelectorAll('main')];
    return scrollers.some((element) => element.scrollWidth > element.clientWidth + 1);
  });
}
