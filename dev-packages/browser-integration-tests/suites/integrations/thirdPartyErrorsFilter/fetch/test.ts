import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { envelopeRequestParser, waitForErrorRequest } from '../../../../utils/helpers';

const bundle = process.env.PW_BUNDLE || '';
// thirdPartyErrorFilterIntegration is only available in the NPM package
if (bundle.startsWith('bundle')) {
  bugtrackTest.skip();
}

bugtrackTest('tags a failed fetch from a third-party script as third-party code', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  await page.route('http://bugtrack-test-external.io/fail', route => route.abort());
  await page.route('**/thirdPartyScript.js', route =>
    route.fulfill({
      status: 200,
      body: readFileSync(join(__dirname, 'thirdPartyScript.js')),
    }),
  );

  const errorEventPromise = waitForErrorRequest(page, e => e.exception?.values?.[0]?.type === 'TypeError');

  await page.goto(url);

  const errorEvent = envelopeRequestParser(await errorEventPromise);
  expect(errorEvent.tags?.third_party_code).toBe(true);
});
