import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { getFirstBugTrackEnvelopeRequest } from '../../../../utils/helpers';

bugtrackTest('Instrumentation should capture errors in setTimeout', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const eventData = await getFirstBugTrackEnvelopeRequest<Event>(page, url);

  expect(eventData.exception?.values).toHaveLength(1);
  expect(eventData.exception?.values?.[0]).toMatchObject({
    type: 'Error',
    value: 'setTimeout_error',
    mechanism: {
      type: 'auto.browser.browserapierrors.setTimeout',
      handled: false,
    },
    stacktrace: {
      frames: expect.any(Array),
    },
  });
});
