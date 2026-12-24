import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../../utils/fixtures';
import { getFirstBugTrackEnvelopeRequest } from '../../../../../utils/helpers';

bugtrackTest('should capture unhandledrejection with a complex object', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const eventData = await getFirstBugTrackEnvelopeRequest<Event>(page, url);

  expect(eventData.exception?.values).toHaveLength(1);
  expect(eventData.exception?.values?.[0]).toMatchObject({
    type: 'UnhandledRejection',
    value: 'Object captured as promise rejection with keys: a, b, c, d, e',
    mechanism: {
      type: 'auto.browser.global_handlers.onunhandledrejection',
      handled: false,
    },
  });
});
