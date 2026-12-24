import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../utils/fixtures';
import { getMultipleBugTrackEnvelopeRequests } from '../../../utils/helpers';

bugtrackTest('should allow to ignore specific errors', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const events = await getMultipleBugTrackEnvelopeRequests<Event>(page, 2, { url });

  expect(events[0].exception?.values?.[0].type).toEqual('Error');
  expect(events[0].exception?.values?.[0].value).toEqual('foo');
  expect(events[1].exception?.values?.[0].type).toEqual('Error');
  expect(events[1].exception?.values?.[0].value).toEqual('bar');

  const count = await page.evaluate('window._errorCount');
  expect(count).toEqual(2);
});
