import { expect } from '@playwright/test';
import { bugtrackTest } from '../../../../utils/fixtures';
import { envelopeRequestParser, waitForErrorRequestOnUrl } from '../../../../utils/helpers';

bugtrackTest(
  'bugtrackOnLoad callback is called before BugTrack.onLoad() and handles errors in handler',
  async ({ getLocalTestUrl, page }) => {
    const errors: string[] = [];

    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    const url = await getLocalTestUrl({ testDir: __dirname });
    const req = await waitForErrorRequestOnUrl(page, url);

    const eventData = envelopeRequestParser(req);

    expect(eventData.message).toBe('Test exception');

    expect(await page.evaluate('BugTrack.getClient().getOptions().tracesSampleRate')).toEqual(0.123);

    expect(errors).toEqual([
      'Error while calling `bugtrackOnLoad` handler:',
      expect.stringContaining('Error: bugtrackOnLoad error'),
    ]);
  },
);
