import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../utils/fixtures';
import { getFirstBugTrackEnvelopeRequest } from '../../../utils/helpers';

bugtrackTest('should allow to ignore specific urls', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const eventData = await getFirstBugTrackEnvelopeRequest<Event>(page, url);

  expect(eventData.exception?.values?.[0].type).toEqual('Error');
  expect(eventData.exception?.values?.[0].value).toEqual('pass');

  const count = await page.evaluate('window._errorCount');
  expect(count).toEqual(1);
});
