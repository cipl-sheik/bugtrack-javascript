import { expect, test } from '@playwright/test';
import { SDK_VERSION } from '@bugtrack/core';
import { waitForError } from '@bugtrack-internal/test-utils';
import { APP_NAME, RUNTIME } from './constants';

test('sends the Hono SDK info and does not install the default Hono integration', async ({ baseURL }) => {
  const errorPromise = waitForError(
    APP_NAME,
    event => event.exception?.values?.[0]?.value === 'Error for the SDK test',
  );

  await fetch(`${baseURL}/sdk-error`);

  const errorEvent = await errorPromise;

  expect(errorEvent.sdk).toMatchObject({
    name: 'bugtrack.javascript.hono',
    version: SDK_VERSION,
    packages: [
      { name: 'npm:@bugtrack/hono', version: SDK_VERSION },
      { name: `npm:@bugtrack/${RUNTIME}`, version: SDK_VERSION },
    ],
  });
  // The runtime SDKs install Hono by default. The `bugtrack()` middleware instruments Hono instead.
  expect(errorEvent.sdk?.integrations).not.toContain('Hono');
});
