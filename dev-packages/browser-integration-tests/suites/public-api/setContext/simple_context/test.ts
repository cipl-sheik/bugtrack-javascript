import { expect } from '@playwright/test';
import type { Event } from '@bugtrack/core';
import { bugtrackTest } from '../../../../utils/fixtures';
import { getFirstBugTrackEnvelopeRequest } from '../../../../utils/helpers';

bugtrackTest('should set a simple context', async ({ getLocalTestUrl, page }) => {
  const url = await getLocalTestUrl({ testDir: __dirname });

  const eventData = await getFirstBugTrackEnvelopeRequest<Event>(page, url);

  expect(eventData.message).toBe('simple_context_object');
  expect(eventData.contexts).toMatchObject({
    foo: {
      bar: 'baz',
    },
  });
});
