import { test as setup, expect } from '@playwright/test';
import { PASSWORD, STATE } from './fixtures';

// Sign in once per person and reuse the session: sign-in is limited to 30 a minute.
for (const username of ['elena', 'ana', 'ben', 'carla']) {
  setup(`sign in as ${username}`, async ({ request }) => {
    const response = await request.post('/api/auth/sign-in', {
      data: { workspace: 'torquebay', username, password: PASSWORD },
    });
    expect(response.ok()).toBeTruthy();
    await request.storageState({ path: STATE(username) });
  });
}
