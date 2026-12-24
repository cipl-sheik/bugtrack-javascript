import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../../utils/fixtures';
import { getFirstBugTrackEnvelopeRequest } from '../../../../../utils/helpers';

bugtrackTest('filters sensitive query params in the fetch breadcrumb URL', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  await page.route('**/foo?*', route => route.fulfill({ status: 200, body: '{}' }));

  const eventData = await getFirstBugTrackEnvelopeRequest<Event>(page, url);

  expect(eventData.breadcrumbs).toEqual([
    {
      timestamp: expect.any(Number),
      category: 'fetch',
      type: 'http',
      data: {
        method: 'GET',
        status_code: 200,
        url: 'http://bugtrack-test.io/foo?token=[Filtered]&page=1',
      },
    },
  ]);
});
