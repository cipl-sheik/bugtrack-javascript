import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { getFirstBugTrackEnvelopeRequest } from '../../../../utils/helpers';

bugtrackTest('should set extras from multiple consecutive calls', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const eventData = await getFirstBugTrackEnvelopeRequest<Event>(page, url);

  expect(eventData.message).toBe('consecutive_calls');
  expect(eventData.extra).toMatchObject({
    extra: [],
    Infinity: 2,
    null: '[Infinity]',
    obj: { foo: ['bar', 'baz', 1] },
  });
});
