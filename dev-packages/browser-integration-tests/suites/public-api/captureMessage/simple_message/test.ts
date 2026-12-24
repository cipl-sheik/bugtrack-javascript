import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { getFirstBugTrackEnvelopeRequest } from '../../../../utils/helpers';

bugtrackTest('should capture a simple message string', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const eventData = await getFirstBugTrackEnvelopeRequest<Event>(page, url);

  expect(eventData.message).toBe('foo');
  expect(eventData.level).toBe('info');
  expect(eventData.exception?.values?.[0]).toEqual({
    mechanism: {
      handled: true,
      type: 'generic',
      synthetic: true,
    },
    stacktrace: {
      frames: expect.arrayContaining([expect.any(Object), expect.any(Object)]),
    },
    value: 'foo',
  });
});
