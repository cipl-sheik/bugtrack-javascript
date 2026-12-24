import { expect, test } from '@playwright/test';
import { getRuntime } from '@bugtrack-internal/test-utils';

test.skip(getRuntime() !== 'cloudflare', 'Covers the Worker entry and `tunnelRoute` of `vite.cloudflare.config.ts`');

test("Keeps the Worker's ExecutionContext when the BugTrack Vite plugins wrap the server entry", async ({ request }) => {
  const response = await request.get('/test-execution-context');

  expect(await response.text()).toBe('function');
});

test('Answers a fixed tunnelRoute with the DSN that `withBugTrack` initializes', async ({ request }) => {
  // A DSN the server doesn't allow, so the tunnel answers without forwarding anywhere.
  const envelopeHeader = { dsn: 'https://other@o1.ingest.bugtrack.io/42', sent_at: new Date().toISOString() };
  const response = await request.post('/monitoring', {
    data: `${JSON.stringify(envelopeHeader)}\n`,
    headers: { 'Content-Type': 'application/x-bugtrack-envelope' },
  });

  expect(response.status()).toBe(403);
});
