import { expect } from '@playwright/test';
import { SDK_VERSION } from '@bugtrack/browser';
import { bugtrackTest } from '../../../../utils/fixtures';
import { envelopeRequestParser, waitForErrorRequestOnUrl } from '../../../../utils/helpers';

bugtrackTest('captureException works', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });
  const req = await waitForErrorRequestOnUrl(page, url);

  const eventData = envelopeRequestParser(req);

  expect(eventData.message).toBe('Test exception');
});

bugtrackTest('should capture correct SDK metadata', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });
  const req = await waitForErrorRequestOnUrl(page, url);

  const eventData = envelopeRequestParser(req);

  expect(eventData.sdk).toMatchObject({
    name: 'bugtrack.javascript.browser',
    version: SDK_VERSION,
    integrations: expect.any(Object),
    packages: [
      {
        name: 'loader:@bugtrack/browser',
        version: SDK_VERSION,
      },
    ],
  });
});
